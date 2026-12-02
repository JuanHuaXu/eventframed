import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const policies=['one8','one16','two8','two8','one16','one8'];
const cuts=['before-flip','flip-uncommitted','after-flip','after-intent','after-native','after-receipt'];
const p=(xs,q)=>xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*q)-1]/1000;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  assert(log.includes('HANDOFF_FAIL_CLOSED pending_unchanged=true'));
  const faults=[];
  const seen=[];
  for(const line of log.split('\n')){
    const cut=line.match(/HANDOFF_CRASH (\S+) (\d) (true|false) (\d+)$/);
    if(cut){
      faults.push(cut[1]);
      const index=cuts.indexOf(cut[1]);
      assert(index>=0);
      assert.equal(+cut[2],index<2?0:1);
      assert.equal(cut[3],index<4?'false':'true');
      console.log(JSON.stringify({build,cut:cut[1],reopenMs:+cut[4]/1000}));
    }
    const load=line.match(/HANDOFF_LOAD (.+)$/);
    if(!load)continue;
    const r=JSON.parse(load[1]);
    seen.push(r.Policy);
    const expected=r.Policy==='one8'?1:9;
    assert.equal(r.Accepted,expected);
    assert.equal(r.Busy,11-expected);
    assert.equal(r.CaptureUS.length,11);
    assert.equal(r.RecallUS.length,32);
    assert.equal(r.CutoffMisses,7);
    assert([...r.CaptureUS,...r.RecallUS,r.OpenUS].every(n=>n>=0&&Number.isFinite(n)));
    const acks=r.CaptureUS.slice(0,expected);
    console.log(JSON.stringify({build,policy:r.Policy,accepted:r.Accepted,busy:r.Busy,
      timely:acks.filter(x=>x<100000).length,firstMs:acks[0]/1000,
      ninthTotalMs:expected>1?acks[1]/1000:null,
      captureP95Ms:p(acks,.95),exactLookupP95Ms:p(r.RecallUS,.95),
      reopenMs:r.OpenUS/1000,cutoffMisses:r.CutoffMisses}));
  }
  assert.deepEqual(seen,policies);
  assert.deepEqual(faults,cuts);
}
