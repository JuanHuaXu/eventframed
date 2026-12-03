import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const dir = process.argv[2] ?? fileURLToPath(new URL('.', import.meta.url));
const controls = readFileSync(join(dir,'controls.txt'),'utf8');
assert.match(controls,/^--- PASS: TestResearchAuditCutoff \(/m);
assert.match(controls,/^--- PASS: TestResearchAuditWakeBudget \(/m);
assert.equal((controls.match(/^        --- PASS: TestResearchAuditCutoff\//gm) ?? []).length,24);
assert.match(controls,/^PASS$/m);
let raw;
try {
  raw = readFileSync(join(dir,'contract.txt'),'utf8');
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
  raw = gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();
}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag = 'DAEMON_WAVE ';
const rows = raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,6);
const policies = ['fast-depth128','fast-depth8','fast-wake8'];
const tiers = {capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const servingOps = ['capture','recall','audit'];
const nn = n=>Number.isSafeInteger(n)&&n>=0;
const pct = (xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1]:null;
const waves = {};
for (const [i,r] of rows.entries()) {
  const seed = i<3?208593690:1469792172, policy = policies[i<3?i:5-i];
  assert.equal(r.Seed,seed);
  assert.equal(r.Policy,policy);
  assert.equal(r.CadenceMS,50);
  assert.equal(r.Profile,false);
  assert.equal(r.AfterIdle.enabled,false);
  assert.equal(r.Replayed,960);
  assert.equal(r.Archives,0);
  assert.equal(r.Offers.length,4*(240+600+72+10));
  assert.ok(nn(r.ReadyNS)&&nn(r.FreshNS)&&r.ReadyNS<=r.FreshNS);
  const service = {};
  for (const [name,[count,budget]] of Object.entries(tiers)) {
    const offers = r.Offers.filter(o=>o.Op===name);
    assert.equal(offers.length,count*4);
    let total=0,late=0;
    const ages=[];
    for (const [idx,o] of offers.entries()) {
      const b=Math.floor(idx/count),j=idx%count, clustered=b%2===1;
      const expected = name==='capture'?(clustered?Math.floor(j/4)*100+j%4*2:j*25)
        :name==='recall'?(clustered?Math.floor(j/10)*100+j%10*2:j*10)+1
        :name==='audit'?Math.floor(j/3)*250+3:j*500+495;
      assert.equal(o.Offer,(b*6000+expected)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      const time=o.Done-o.Offer;
      ages.push(time);
      if(o.Code===200){
        total++;
        if(name==='recall'||name==='audit')assert.ok(o.Journal&&o.Probe===null);
      }
      if(o.Code!==200||time>budget*1e6)late++;
    }
    service[name]={total,late,p99NS:pct(ages,.99)};
  }
  assert.equal(service.capture.total,r.Replayed);
  assert.equal(r.LiveJournals,service.recall.total+service.audit.total+2);
  const q=r.Background, capacity=policy===policies[0]?128:8;
  const starts=q.LabDispatchAgeNS??[], finishes=q.LabCompleteAgeNS??[];
  assert.ok(q.enabled&&q.capacity===capacity&&nn(q.queue_depth)&&q.queue_depth<=capacity);
  assert.ok(nn(q.LabWakeStarts)&&q.LabWakeStarts<=starts.length);
  assert.ok(q.LabTicks>0&&q.LabBusyTicks<=q.LabTicks&&starts.length<=q.LabTicks,'too many starts for processed ticks');
  if(policy!==policies[2]){
    assert.equal(q.LabWakeStarts,0);
    assert.ok(starts.length<=q.LabTicks-q.LabBusyTicks);
  }
  assert.ok([...starts,...finishes].every(nn));
  assert.equal(finishes.length,q.completed_total);
  assert.equal(starts.length,finishes.length+q.failed_total+q.stale_total+q.running);
  assert.ok(q.enqueued_total-starts.length-q.queue_depth>=0&&q.enqueued_total-starts.length-q.queue_depth<=1);
  const nominations=q.dropped_total+q.enqueued_total+q.deduplicated_total;
  assert.equal(nominations,service.recall.total+service.audit.total+1,'nominations not fully accounted');
  (waves[seed]??={})[policy]={service,replayed:r.Replayed,journals:r.LiveJournals,restartNS:r.FreshNS,worker:{
    nominations, completed:finishes.length,timely:finishes.filter(t=>t<=1e9).length, dropped:q.dropped_total,
    stale:q.stale_total,failed:q.failed_total,deduplicated:q.deduplicated_total,backlog:q.queue_depth,
    starts:starts.length,wakes:q.LabWakeStarts,ticks:q.LabTicks,busy:q.LabBusyTicks, completionP95NS:pct(finishes,.95)
  }};
}
function compare(base,a,wake) {
  const serving=Object.fromEntries(servingOps.map(k=>[k,a.service[k].late<=base.service[k].late&&a.service[k].p99NS<=1.05*base.service[k].p99NS]));
  const timely=a.worker.timely>base.worker.timely, volume=a.worker.completed>=.95*base.worker.completed;
  const used=!wake||a.worker.wakes>0;
  return {timely,volume,used,serving,
    relative:timely&&volume&&used&&a.worker.failed===0&&Object.values(serving).every(Boolean),
    absolute:a.restartNS<=1e8&&servingOps.every(k=>a.service[k].late===0)};
}
const gates=Object.fromEntries(Object.entries(waves).map(([seed,z])=>{
  const [long,short,wake]=policies.map(p=>z[p]);
  return [seed,{depth:compare(long,short,false),wake:compare(short,wake,true),combined:compare(long,wake,true)}];
}));
console.log(JSON.stringify({waves,gates},null,2));
