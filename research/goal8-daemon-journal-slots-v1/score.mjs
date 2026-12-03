import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const controls=readFileSync(join(dir,'controls.txt'),'utf8');
const graph=readFileSync(join(dir,'graph-controls.txt'),'utf8');
const slots=readFileSync(join(dir,'slot-controls.txt'),'utf8');
assert.match(controls,/^--- PASS: TestResearchAuditWakeBudget \(/m);
assert.equal((controls.match(/^        --- PASS: TestResearchAuditCutoff\//gm)??[]).length,24);
assert.equal((graph.match(/^    --- PASS: TestResearchDaemonGraphPair\//gm)??[]).length,5);
for(const mode of ['cancelled','visible','future'])
  assert.ok(slots.includes('--- PASS: TestResearchDaemonJournalSlots/'+mode+' ('),'missing directed slot control');
assert.match(slots,/^PASS$/m);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const policies=['fast-off','fast-off-slots','fast-wake','fast-wake-slots'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const ops=['capture','recall','audit'],nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=x=>x.slice().sort((a,b)=>a-b)[Math.ceil(x.length*.99)-1];
const waves={};
for(const [i,r] of rows.entries()){
  const seed=i<4?208593690:1469792172,policy=policies[i<4?i:7-i];
  assert.equal(r.Seed,seed);
  assert.equal(r.Policy,policy);
  assert.equal(r.CadenceMS,50);
  assert.equal(r.Profile,false);
  assert.equal(r.Replayed,960);
  assert.equal(r.Archives,0);
  assert.equal(r.AfterIdle.enabled,false);
  assert.ok(nn(r.ReadyNS)&&nn(r.FreshNS)&&r.ReadyNS<=r.FreshNS);
  assert.equal(r.Offers.length,4*(240+600+72+10));
  const service={},lateRecallSlots=[];
  for(const [name,[count,budget]] of Object.entries(tiers)){
    const offers=r.Offers.filter(o=>o.Op===name);
    assert.equal(offers.length,count*4);
    let total=0,late=0;
    const ages=[];
    for(const [idx,o] of offers.entries()){
      const b=Math.floor(idx/count),j=idx%count,burst=b%2===1;
      const expected=name==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
        :name==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
        :name==='audit'?Math.floor(j/3)*250+3:j*500+495;
      assert.equal(o.Offer,(b*6000+expected)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      const age=o.Done-o.Offer;
      ages.push(age);
      if(o.Code===200){
        total++;
        if(name==='recall'||name==='audit')assert.ok(o.Journal&&o.Probe===null);
      }
      if(o.Code!==200||age>budget*1e6){
        late++;
        if(name==='recall')lateRecallSlots.push({id:o.ID,offerNS:o.Offer,latencyNS:age,code:o.Code});
      }
    }
    service[name]={total,late,p99NS:p99(ages)};
  }
  assert.equal(service.capture.total,r.Replayed);
  assert.equal(r.LiveJournals,service.recall.total+service.audit.total+2);
  const q=r.Background,starts=q.LabDispatchAgeNS??[],finishes=q.LabCompleteAgeNS??[];
  assert.ok(q.enabled&&q.capacity===8&&nn(q.queue_depth)&&q.queue_depth<=8);
  assert.ok(q.LabGraphHits>=r.LiveJournals-1,'missing coherent graph coverage');
  assert.ok(nn(q.LabJournalAcquired)&&nn(q.LabJournalPeak));
  if(policy.endsWith('slots')){
    assert.ok(q.LabJournalAcquired>=r.LiveJournals-1&&q.LabJournalPeak>=1&&q.LabJournalPeak<=2,'slot cap not exercised');
  }else assert.ok(q.LabJournalAcquired===0&&q.LabJournalPeak===0,'control acquired journal slot');
  assert.ok(nn(q.LabWakeStarts)&&q.LabWakeStarts<=starts.length&&nn(q.LabTicks)&&q.LabBusyTicks<=q.LabTicks&&starts.length<=q.LabTicks);
  assert.ok([...starts,...finishes].every(nn));
  assert.equal(finishes.length,q.completed_total);
  assert.equal(starts.length,finishes.length+q.failed_total+q.stale_total+q.running);
  assert.ok(q.enqueued_total-starts.length-q.queue_depth>=0&&q.enqueued_total-starts.length-q.queue_depth<=1);
  const nominations=q.dropped_total+q.enqueued_total+q.deduplicated_total;
  assert.equal(nominations,service.recall.total+service.audit.total+1,'nominations not fully accounted');
  if(policy.includes('off'))assert.ok(q.dropped_total===nominations&&q.LabTicks===0&&starts.length===0&&q.queue_depth===0);
  else assert.ok(q.LabTicks>0&&q.LabWakeStarts>0);
  lateRecallSlots.sort((a,b)=>a.offerNS-b.offerNS);
  const lateRecall=lateRecallSlots.length?{
    first:lateRecallSlots[0],last:lateRecallSlots.at(-1),
    longest:lateRecallSlots.reduce((a,b)=>a.latencyNS>=b.latencyNS?a:b),
    byBlock:Array.from({length:4},(_,b)=>lateRecallSlots.filter(o=>Math.floor(o.offerNS/6e9)===b).length)
  }:null;
  (waves[seed]??={})[policy]={service,lateRecall,replayed:r.Replayed,journals:r.LiveJournals,restartNS:r.FreshNS,
    graphHits:q.LabGraphHits,slotAcquired:q.LabJournalAcquired,slotPeak:q.LabJournalPeak,
    worker:{nominations,completed:finishes.length,timely:finishes.filter(t=>t<=1e9).length,stale:q.stale_total,
      failed:q.failed_total,dropped:q.dropped_total,backlog:q.queue_depth}};
}
const compare=(c,a)=>{
  const foreground=Object.fromEntries(ops.map(k=>[k,a.service[k].late<=c.service[k].late&&a.service[k].p99NS<=1.05*c.service[k].p99NS]));
  const audit=a.worker.failed===0&&a.worker.timely>=.95*c.worker.timely;
  return {foreground,audit,relative:audit&&Object.values(foreground).every(Boolean),
    absolute:a.restartNS<=1e8&&ops.every(k=>a.service[k].late===0)};
};
const gates=Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,{
  off:compare(z['fast-off'],z['fast-off-slots']),wake:compare(z['fast-wake'],z['fast-wake-slots'])
}]));
console.log(JSON.stringify({waves,gates},null,2));
