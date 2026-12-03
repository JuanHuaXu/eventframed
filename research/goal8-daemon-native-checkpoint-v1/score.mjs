import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const controls=readFileSync(join(dir,'checkpoint-controls.txt'),'utf8');
for(const cut of ['published','interrupted'])assert.ok(controls.includes('--- PASS: TestResearchNativeCheckpoint/'+cut+' ('),'missing checkpoint cut');
assert.match(controls,/^PASS$/m);
assert.match(readFileSync(join(dir,'graph-controls.txt'),'utf8'),/^--- PASS: TestResearchDaemonGraphPair \(/m);
assert.match(readFileSync(join(dir,'controls.txt'),'utf8'),/^--- PASS: TestResearchAuditWakeBudget \(/m);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const modes=['fast-wake-pair','fast-wake-pair-checkpoint','fast-wake-pair-boot','fast-wake-pair-checkpoint-boot'];
const names=['main','store_begin','native_begin','native_end','generation_begin','generation_end','store_end',
  'rank_begin','rank_end','service_begin','service_end','prime_begin','listen_begin','listen_end','capture_enter','capture_durable'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const ops=['capture','recall','audit'],nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=xs=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.99)-1];
const waves={};
for(const [idx,r] of rows.entries()){
  const seed=idx<4?208593690:1469792172,mode=modes[idx<4?idx:7-idx];
  const publish=mode.includes('checkpoint'),traced=mode.endsWith('boot');
  assert.equal(r.Seed,seed);assert.equal(r.Policy,mode);assert.equal(r.Profile,false);
  assert.equal(r.CadenceMS,50);assert.equal(r.Archives,0);assert.equal(r.AfterIdle.enabled,false);
  assert.equal(r.Replayed,960);assert.equal(r.Offers.length,3688);
  assert.ok(nn(r.SpawnNS)&&r.SpawnNS<=r.ReadyNS&&r.ReadyNS<=r.FreshNS);
  const c=r.Checkpoint;
  assert.equal(c.Offer,18250e6,'retimed checkpoint offer');
  assert.ok(nn(c.Start-c.Offer)&&nn(c.Done-c.Start),'bad checkpoint clock');
  assert.equal(c.Published,publish);
  assert.ok(c.Snapshot.runtime_version>=650&&c.Snapshot.runtime_version<960,'unexpected covered runtime');
  const serving={};
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
    let delivered=0,late=0,lateDuringCheckpoint=0;
    const ages=[];
    for(const [i,o] of xs.entries()){
      const b=Math.floor(i/count),j=i%count,burst=b%2===1;
      const ms=op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
        :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
        :op==='audit'?Math.floor(j/3)*250+3:j*500+495;
      assert.equal(o.Offer,(b*6000+ms)*1e6,'retimed foreground offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      if(o.Code===200){
        delivered++;
        if(op==='recall'||op==='audit')assert.ok(o.Journal&&o.Probe===null);
      }
      const age=o.Done-o.Offer;ages.push(age);
      if(o.Code!==200||age>budget*1e6){
        late++;
        if(o.Offer<=c.Done&&o.Done>=c.Start)lateDuringCheckpoint++;
      }
    }
    serving[op]={delivered,late,p99NS:p99(ages),lateDuringCheckpoint};
  }
  assert.equal(serving.capture.delivered,r.Replayed);
  assert.equal(r.LiveJournals,serving.recall.delivered+serving.audit.delivered+2);
  const q=r.Background,finish=q.LabCompleteAgeNS??[],begin=q.LabDispatchAgeNS??[];
  const nominations=q.enqueued_total+q.dropped_total+q.deduplicated_total;
  assert.ok(q.enabled&&q.capacity===8&&q.LabGraphHits>=r.LiveJournals-1);
  assert.ok(q.LabWakeStarts>0&&q.LabWakeStarts<=begin.length&&begin.length<=q.LabTicks);
  assert.equal(finish.length,q.completed_total);
  assert.equal(begin.length,q.completed_total+q.stale_total+q.failed_total+q.running);
  assert.equal(nominations,serving.recall.delivered+serving.audit.delivered+1);
  assert.equal(traced,r.BootStages!==null);
  let child=null;
  if(traced){
    const m=r.BootStages;
    assert.deepEqual(Object.keys(m).sort(),names.slice().sort());
    assert.ok(names.every((name,j)=>nn(m[name])&&(j===0||m[name]>=m[names[j-1]])));
    assert.ok(m.listen_end<=r.ReadyNS&&m.capture_durable<=r.FreshNS);
    child={nativeOpenNS:m.native_end-m.native_begin,generationOpenNS:m.generation_end-m.generation_begin,
      captureNS:m.capture_durable-m.capture_enter};
    assert.ok(child.captureNS<=r.FreshNS-r.ReadyNS);
  }
  (waves[seed]??={})[mode]={serving,replayed:r.Replayed,journals:r.LiveJournals,
    checkpoint:{published:publish,runtimeVersion:c.Snapshot.runtime_version,serviceNS:c.Done-c.Start,offeredNS:c.Done-c.Offer},
    readyNS:r.ReadyNS,freshNS:r.FreshNS,worker:{nominations,completed:finish.length,timely:finish.filter(n=>n<=1e9).length,
      failed:q.failed_total,dropped:q.dropped_total},child};
}
function compare(c,a){
  const foreground=Object.fromEntries(ops.map(k=>[k,a.serving[k].late<=c.serving[k].late&&a.serving[k].p99NS<=1.05*c.serving[k].p99NS]));
  const worker=a.worker.failed===0&&a.worker.timely>=.95*c.worker.timely;
  const maintenance=a.checkpoint.offeredNS<=1e8;
  return {foreground,worker,maintenance,relative:worker&&maintenance&&Object.values(foreground).every(Boolean),
    absolute:a.freshNS<=1e8&&maintenance&&ops.every(k=>a.serving[k].late===0)};
}
const gates=Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,{
  plain:compare(z[modes[0]],z[modes[1]]),boot:compare(z[modes[2]],z[modes[3]]),
  perturbation:{observe:z[modes[2]].freshNS<=1.05*z[modes[0]].freshNS,checkpoint:z[modes[3]].freshNS<=1.05*z[modes[1]].freshNS}
}]));
console.log(JSON.stringify({waves,gates},null,2));
