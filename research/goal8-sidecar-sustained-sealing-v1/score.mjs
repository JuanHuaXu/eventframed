import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','timer','quiet','fallback'];
const offers=[805,1205,2405,2805,4005,4405].map(x=>x*1e6);
function read(label){
  const f=join(dir,label+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const label of ['control','control-race']){
  const s=read(label);
  assert.match(s,/--- PASS: TestClonePair \(/);
  for(const c of ['backup-corpus','backup-staged','backup-copied'])assert.ok(s.includes('PAIR_CUT '+c+' refused'));
  assert.ok(s.includes('PAIR_CUT backup-committed restored'));
}
function p99(rows){
  const ages=rows.map(x=>x.done-x.offer).sort((a,b)=>a-b);
  assert.ok(ages.length>0);
  return ages[Math.ceil(.99*ages.length)-1];
}
function parse(label,profiles){
  const raw=read(label),groups={};
  for(const name of ['TestHandlerAuditTrace','TestStagedCleanupRespectsSeal','TestSealLaneCapacityAndQuiet']){
    assert.ok(raw.includes('--- PASS: '+name+' ('));
  }
  assert.doesNotMatch(raw,/DATA RACE/);
  const tag='REPEATED_SEALS ';
  const rows=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rows.length,profiles.length*modes.length);
  for(const r of rows){
    const profile=r.arrival+'/'+r.seed,mode=r.maintenance;
    assert.ok(profiles.includes(profile)&&modes.includes(mode)&&r.width===4);
    const g=groups[profile]??={};
    assert.ok(!(mode in g));
    const s=g[mode]={};
    if(mode==='none')assert.equal(r.backups,null);
    else{
      assert.deepEqual(r.backups.map(x=>x.offer),offers);
      let prior=0;
      s.backups=r.backups.map(b=>{
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        assert.ok(['busy','expired','oversize','sealed'].includes(b.status));
        if(b.status==='busy'){
          assert.ok(b.clean&&b.staged_bytes===0&&b.staged===0&&!b.forced);
        }else{
          assert.ok(b.began>=prior&&b.staged>=b.began&&b.done>=b.staged&&b.staged_bytes>0&&b.hold_ns>0);
          prior=b.done;
          if(b.status==='sealed'){
            assert.ok(b.seal>=b.staged&&b.done>=b.seal&&b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
            assert.ok(b.staged_bytes<=64*1024*1024);
            if(mode==='timer')assert.ok(b.seal>=b.offer+65e6);
            if(b.forced){
              assert.equal(mode,'fallback');
              assert.ok(b.seal>=b.offer+280e6);
            }
          }else assert.ok(b.clean&&b.seal===0);
        }
        return {status:b.status,forced:b.forced,bytes:b.staged_bytes,holdNS:b.hold_ns,
          startNS:b.began-b.offer,completionNS:b.done-b.offer,
          sealNS:b.seal?b.done-b.seal:null,
          onTime:b.status==='sealed'&&b.done-b.offer<=1500e6,sealPending:b.seal_pending,restoreNS:b.restore_ns};
      });
    }
    for(const [key,n,deadline] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const a=r[key];
      assert.equal(a.length,n);
      for(const x of a)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=a.filter(x=>x.status===200).length;
      if(key!=='audit')assert.equal(success,r.durable[key]);
      const near=a.filter(x=>offers.some(off=>x.offer>=off&&x.offer<off+400e6));
      s[key]={offered:n,success,missed:a.filter(x=>x.status!==200||x.done-x.offer>deadline).length,
        p99NS:p99(a),nearN:near.length,nearP99NS:p99(near)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,modes.length);
  return groups;
}
const ordinary=parse('ordinary',['steady/669241','steady/905417','burst/669241','burst/905417']);
const race=parse('race',['burst/669241']);
const gates=Object.fromEntries(modes.slice(1).map(mode=>[mode,Object.fromEntries(Object.entries(ordinary).map(([k,g])=>{
  const s=g[mode],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const captureRelative=s.capture.p99NS<=1.05*base.capture.p99NS;
  const recallRelative=s.recall.p99NS<=1.05*base.recall.p99NS;
  const onTime=s.backups.filter(x=>x.onTime).length;
  return [k,{absolute,captureRelative,recallRelative,onTime,joint:absolute&&captureRelative&&recallRelative&&onTime===6}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
