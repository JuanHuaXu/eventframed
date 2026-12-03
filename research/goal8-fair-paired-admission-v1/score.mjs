import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','timer','gen-proof','gen-fair','gen-fair-50'];
const offers=[805,1205,2405,2805,4005,4405].map(n=>n*1e6);
function read(k){
  const path=join(dir,k+'.txt');
  try{return readFileSync(path,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(path+'.gz')).toString('utf8');}
}
for(const f of ['control','control-race']){
  const s=read(f);
  assert.doesNotMatch(s,/DATA RACE/);
  for(const t of ['TestGenerationNativePair','TestPendingRecovery','TestProofRetainsOfferBoundary',
    'TestVerifiedImportBounds','TestJointFenceRetryReleasesOuter','TestFairCorpusWriterPrecedesLateReader',
    'TestFairCorpusCancellationUnqueues']){
    assert.ok(s.includes('--- PASS: '+t+' ('));
  }
}
const p99=xs=>xs.map(x=>x.done-x.offer).sort((a,b)=>a-b)[Math.ceil(.99*xs.length)-1];
function parse(f,profiles){
  const raw=read(f),tag='FAIR_PAIRED ',groups={};
  assert.match(raw,/--- PASS: TestHandlerAuditTrace \(/);
  assert.doesNotMatch(raw,/DATA RACE/);
  const rs=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rs.length,modes.length*profiles.length);
  for(const r of rs){
    const id=r.arrival+'/'+r.seed,mode=r.maintenance;
    assert.ok(profiles.includes(id)&&modes.includes(mode)&&r.width===4);
    const g=groups[id]??={};
    assert.ok(!(mode in g));
    const s=g[mode]={rotations:r.rotations??[]};
    assert.equal(s.rotations.length,mode.startsWith('gen-')?3:0);
    if(mode==='none')assert.equal(r.backups,null);
    else{
      assert.deepEqual(r.backups.map(b=>b.offer),offers);
      s.backups=r.backups.map(b=>{
        const t=b.fences;
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status==='sealed'){
          assert.ok(b.staged>=b.began&&b.seal>=b.offer+65e6&&b.done>=b.seal&&b.hold_ns>0);
          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
          if(mode.startsWith('gen-')){
            assert.ok(t.outer_queued_ns>0&&t.outer_queued_ns<=t.acquire_ns&&t.outer_hold_ns===b.hold_ns);
            assert.ok(t.native_ns>0&&t.native_ns<=t.journal_critical_ns);
            assert.ok(t.journal_critical_ns+t.inner_wait_ns<=b.hold_ns);
            if(mode.startsWith('gen-fair'))assert.equal(t.inner_wait_ns,0);
          }
        }else{
          assert.ok(['busy','expired','oversize','lock-deadline'].includes(b.status)&&b.clean);
          if(b.status==='lock-deadline'){
            assert.ok(mode.startsWith('gen-fair'));
            assert.equal(b.staged+b.seal+b.hold_ns,0);
          }
        }
        return {status:b.status,completionNS:b.done-b.offer,onTime:b.status==='sealed'&&b.done-b.offer<=1500e6,
          holdNS:b.hold_ns,restoreNS:b.restore_ns,fences:t};
      });
    }
    for(const [k,n,d] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const xs=r[k];
      assert.equal(xs.length,n);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      s[k]={success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>d).length,p99NS:p99(xs)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,modes.length);
  return groups;
}
const ordinary=parse('ordinary',['steady/669241','steady/905417','burst/669241','burst/905417']);
const race=parse('race',['burst/669241']);
const gates=Object.fromEntries(Object.entries(ordinary).map(([k,g])=>[k,Object.fromEntries(modes.slice(1).map(m=>{
  const s=g[m],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const relative=s.capture.p99NS<=1.05*base.capture.p99NS&&s.recall.p99NS<=1.05*base.recall.p99NS;
  const onTime=s.backups.filter(b=>b.onTime).length;
  return [m,{absolute,relative,onTime,joint:absolute&&relative&&onTime===6}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
