import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','timer','gen-proof','gen-final'];
const offers=[805,1205,2405,2805,4005,4405].map(n=>n*1e6);
const phases=['initial_hold_ns','initial_sync_ns','validation_ns','final_hold_ns','final_sync_ns'];
const pct=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.ceil(q*a.length)-1];
function read(k){
  const path=join(dir,k+'.txt');
  try{return readFileSync(path,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(path+'.gz')).toString('utf8');}
}
for(const file of ['control','control-race']){
  const s=read(file);
  assert.doesNotMatch(s,/DATA RACE/);
  for(const t of ['TestGenerationNativePair','TestPendingRecovery','TestProofRetainsOfferBoundary',
    'TestFinalPublicationLeavesSuccessorWritable','TestFinalPublicationCuts',
    'TestFinalPublicationCuts/final-before-disk','TestFinalPublicationCuts/final-after-disk']){
    assert.ok(s.includes('--- PASS: '+t+' ('));
  }
}
function parse(file,profiles){
  const raw=read(file),tag='FINAL_AUTHORITY ',groups={};
  assert.match(raw,/--- PASS: TestHandlerAuditTrace \(/);
  assert.doesNotMatch(raw,/DATA RACE/);
  const rs=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rs.length,modes.length*profiles.length);
  for(const r of rs){
    const profile=r.arrival+'/'+r.seed,m=r.maintenance;
    assert.ok(profiles.includes(profile)&&modes.includes(m)&&r.width===4);
    const g=groups[profile]??={};
    assert.ok(!(m in g));
    const s=g[m]={rotations:r.rotations??[],phases:r.authority_phases??[]};
    assert.equal(s.rotations.length,m.startsWith('gen-')?3:0);
    assert.equal(s.phases.length,s.rotations.length);
    for(const [i,t] of s.phases.entries()){
      for(const n of phases)assert.ok(t[n]>0);
      assert.ok(t.initial_sync_ns<=t.initial_hold_ns);
      if(m==='gen-proof')assert.ok(t.final_sync_ns<=t.final_hold_ns);
      assert.ok(t.initial_hold_ns+t.final_hold_ns+t.validation_ns<=s.rotations[i]);
    }
    if(m==='none')assert.equal(r.backups,null);
    else{
      assert.deepEqual(r.backups.map(b=>b.offer),offers);
      s.backups=r.backups.map(b=>{
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status==='sealed'){
          assert.ok(b.staged>=b.began&&b.seal>=b.offer+65e6&&b.done>=b.seal&&b.hold_ns>0);
          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
          if(m.startsWith('gen-')){
            assert.ok(b.fences.outer_hold_ns===b.hold_ns);
            assert.ok(b.fences.native_ns>0&&b.fences.native_ns<=b.fences.journal_critical_ns);
            assert.ok(b.fences.journal_critical_ns+b.fences.inner_wait_ns<=b.hold_ns);
          }
        }else assert.ok(['busy','expired','oversize'].includes(b.status)&&b.clean);
        return {status:b.status,completionNS:b.done-b.offer,onTime:b.status==='sealed'&&b.done-b.offer<=1500e6,
          holdNS:b.hold_ns,restoreNS:b.restore_ns,fences:b.fences};
      });
    }
    for(const [k,n,d] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const xs=r[k];
      assert.equal(xs.length,n);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      s[k]={success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>d).length,p99NS:pct(xs.map(x=>x.done-x.offer),.99)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,modes.length);
  return groups;
}
const ordinary=parse('ordinary',['steady/669241','steady/905417','burst/669241','burst/905417']);
const race=parse('race',['burst/669241']);
const summary=Object.fromEntries(modes.slice(2).map(m=>{
  const a=Object.values(ordinary).flatMap(g=>g[m].phases);
  return [m,Object.fromEntries(phases.map(k=>{
    const xs=a.map(x=>x[k]);
    return [k,{n:xs.length,medianNS:pct(xs,.5),maxNS:Math.max(...xs)}];
  }))];
}));
const gates=Object.fromEntries(Object.entries(ordinary).map(([k,g])=>[k,Object.fromEntries(modes.slice(1).map(m=>{
  const s=g[m],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const relative=s.capture.p99NS<=1.05*base.capture.p99NS&&s.recall.p99NS<=1.05*base.recall.p99NS;
  const onTime=s.backups.filter(b=>b.onTime).length;
  return [m,{absolute,relative,onTime,joint:absolute&&relative&&onTime===6}];
}))]));
console.log(JSON.stringify({ordinary,race,summary,gates},null,2));
