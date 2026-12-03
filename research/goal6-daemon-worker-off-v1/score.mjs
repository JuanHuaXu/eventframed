import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const controls=readFileSync(join(dir,'controls.txt'),'utf8');
assert.match(controls,/^--- PASS: TestResearchAuditCutoff \(/m);
assert.match(controls,/^--- PASS: TestResearchAuditWakeBudget \(/m);
assert.equal((controls.match(/^        --- PASS: TestResearchAuditCutoff\//gm)??[]).length,24);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ';
const rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const policies=['fast-off','fast-wake','fast-off-trace','fast-wake-trace'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const ops=['capture','recall','audit'];
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const sum=x=>x.reduce((a,b)=>a+b,0);
const pct=(x,q)=>x.length?x.slice().sort((a,b)=>a-b)[Math.ceil(x.length*q)-1]:null;
const traceFields={build:'CandidateBuild',graph:'GraphRead',snapshot:'SnapshotRead',support:'SupportRead',residual:'ResidualRead'};

function spans(o){
  const p=o.Probe.Server;
  const d={dispatch:o.Start-o.Offer,clientOutside:o.ClientNS-p.HTTP,
    responseCheck:o.Done-o.Start-o.ClientNS,decode:p.Decode,search:p.Search,state:p.Model,rank:p.Rank,
    receipt:p.Receipt,pack:p.Pack,encode:p.Encode,
    serviceOther:p.Service-p.Search-p.Model-p.Rank-p.Receipt-p.Pack,
    httpOther:p.HTTP-p.Decode-p.Service-p.Encode};
  assert.ok(Object.values(d).every(nn)&&sum(Object.values(d))===o.Done-o.Offer,'foreground accounting');
  const parts=Object.fromEntries(Object.entries(traceFields).map(([k,v])=>[k,p[v]]));
  parts.other=p.Model-sum(Object.values(parts));
  assert.ok(Object.values(parts).every(nn),'candidate/state nested intervals overlap');
  const journal={writerFence:0,stripe:0,journalQueue:0,sqliteCommit:0,sync:0};
  for(const j of o.Probe.Journals){
    if(j.writer>0){
      assert.ok(j.enter<=j.encoded&&j.encoded<=j.stripe&&j.stripe<=j.writer&&j.writer<=j.return);
      journal.stripe+=j.stripe-j.encoded;
      journal.writerFence+=j.writer-j.stripe;
    }
    journal.journalQueue+=j.journal_queue_ns??0;
    journal.sqliteCommit+=j.journal_commit_ns??0;
    journal.sync+=(j.sync?.fsync_ns??0)+(j.sync?.full_sync_ns??0);
  }
  assert.ok(Object.values(journal).every(nn)&&journal.sync<=journal.sqliteCommit&&sum(Object.values(journal))-journal.sync<=p.Receipt,'receipt nested intervals overlap');
  assert.ok(p.Attempts>=1&&p.Attempts<=5);
  return {...d,...parts,...journal,attempts:p.Attempts};
}

const waves={};
for(const [i,r] of rows.entries()){
  const seed=i<4?208593690:1469792172,policy=policies[i<4?i:7-i];
  assert.equal(r.Seed,seed);
  assert.equal(r.Policy,policy);
  const isOff=policy.includes('off'),profile=policy.includes('trace');
  assert.equal(r.CadenceMS,50);
  assert.equal(r.Profile,profile);
  assert.equal(r.Replayed,960);
  assert.equal(r.Archives,0);
  assert.equal(r.AfterIdle.enabled,false);
  assert.ok(nn(r.ReadyNS)&&nn(r.FreshNS)&&r.ReadyNS<=r.FreshNS);
  assert.equal(r.Offers.length,4*(240+600+72+10));
  const service={}, sampled=[];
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
        if(name==='recall'||name==='audit'){
          assert.ok(o.Journal&&nn(o.ClientNS)&&o.FirstByteNS>0&&o.FirstByteNS<=o.ClientNS);
          assert.equal(o.Probe!==null,profile);
          if(profile){
            const parts=spans(o);
            if(name==='recall')sampled.push({parts,age});
          }
        }
      }
      if(o.Code!==200||age>budget*1e6)late++;
    }
    service[name]={total,late,p99NS:pct(ages,.99)};
  }
  assert.equal(service.capture.total,r.Replayed);
  assert.equal(r.LiveJournals,service.recall.total+service.audit.total+2);
  const q=r.Background,starts=q.LabDispatchAgeNS??[],finishes=q.LabCompleteAgeNS??[];
  assert.ok(q.enabled&&q.capacity===8&&nn(q.queue_depth)&&q.queue_depth<=8);
  assert.ok(nn(q.LabWakeStarts)&&q.LabWakeStarts<=starts.length);
  assert.ok(nn(q.LabTicks)&&q.LabBusyTicks<=q.LabTicks&&starts.length<=q.LabTicks,'too many worker starts');
  assert.ok([...starts,...finishes].every(nn));
  assert.equal(finishes.length,q.completed_total);
  assert.equal(starts.length,finishes.length+q.failed_total+q.stale_total+q.running);
  assert.ok(q.enqueued_total-starts.length-q.queue_depth>=0&&q.enqueued_total-starts.length-q.queue_depth<=1);
  const nominations=q.dropped_total+q.enqueued_total+q.deduplicated_total;
  assert.equal(nominations,service.recall.total+service.audit.total+1,'nominations not fully accounted');
  if(isOff){
    assert.equal(q.dropped_total,nominations);
    assert.ok(q.LabTicks===0&&starts.length===0&&q.queue_depth===0,'worker-off must do no work');
  }else assert.ok(q.LabTicks>0&&q.LabWakeStarts>0);
  sampled.sort((a,b)=>b.age-a.age);
  const median=xs=>Object.fromEntries(Object.keys(xs[0].parts).map(k=>[k,pct(xs.map(x=>x.parts[k]),.5)]));
  (waves[seed]??={})[policy]={service,replayed:r.Replayed,journals:r.LiveJournals,restartNS:r.FreshNS,worker:{
    nominations,completed:finishes.length,timely:finishes.filter(t=>t<=1e9).length,dropped:q.dropped_total,
    stale:q.stale_total,failed:q.failed_total,backlog:q.queue_depth,starts:starts.length,wakes:q.LabWakeStarts,
    ticks:q.LabTicks,busy:q.LabBusyTicks,completionP95NS:pct(finishes,.95)
  },trace:profile?{n:sampled.length,p50:median(sampled),slowest24:median(sampled.slice(0,24))}:null};
}
const compare=(c,a)=>Object.fromEntries(ops.map(k=>[k,a.service[k].late<=c.service[k].late&&a.service[k].p99NS<=1.05*c.service[k].p99NS]));
const absolute=a=>a.restartNS<=1e8&&ops.every(k=>a.service[k].late===0);
const gates=Object.fromEntries(Object.entries(waves).map(([seed,z])=>{
  const [off,wake,offTrace,wakeTrace]=policies.map(p=>z[p]);
  return [seed,{wakeVsOff:compare(off,wake),absoluteOff:absolute(off),absoluteWake:absolute(wake),
    perturbationOff:compare(off,offTrace),perturbationWake:compare(wake,wakeTrace)}];
}));
console.log(JSON.stringify({waves,gates},null,2));
