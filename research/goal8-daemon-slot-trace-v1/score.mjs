import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
for(const [file,pattern] of [
  ['controls.txt',/^--- PASS: TestResearchAuditWakeBudget \(/m],
  ['graph-controls.txt',/^--- PASS: TestResearchDaemonGraphPair \(/m],
  ['slot-controls.txt',/^--- PASS: TestResearchDaemonJournalSlots \(/m]
]) assert.match(readFileSync(join(dir,file),'utf8'),pattern);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const names=['fast-off-slots','fast-wake-slots','fast-off-slots-trace','fast-wake-slots-trace'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const ops=['capture','recall','audit'];
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const pct=(xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1]:null;

function observe(o){
  const p=o.Probe.Server;
  const parts={permit:0,stripe:0,fence:0,lookup:0,insert:0,queue:0,commit:0,witness:0,sync:0,paused:0,
    state:p.Model,search:p.Search,receipt:p.Receipt,clientOutside:o.ClientNS-p.HTTP};
  assert.ok(Number.isSafeInteger(p.Attempts)&&p.Attempts>=1&&p.Attempts<=5);
  assert.ok(sum([p.Decode,p.Service,p.Encode])<=p.HTTP&&sum([p.Search,p.Model,p.Rank,p.Receipt,p.Pack])<=p.Service);
  const windows=[],holds=[];
  let subtotal=0;
  for(const j of o.Probe.Journals){
    const marks=[j.enter,j.encoded,j.slot_end,j.stripe,j.writer,j.lookup_end,j.return];
    assert.ok(marks.every(nn)&&marks.every((m,i)=>i===0||m>=marks[i-1]),'non-monotone receipt marks');
    windows.push([j.enter,j.return]);
    subtotal+=j.return-j.enter;
    parts.permit+=j.slot_end-j.encoded;
    parts.stripe+=j.stripe-j.slot_end;
    parts.fence+=j.writer-j.stripe;
    parts.lookup+=j.lookup_end-j.writer;
    const h={duration:j.return-j.slot_end,lookup:j.lookup_end-j.writer,fence:j.writer-j.stripe,insert:0,
      queue:j.journal_queue_ns??0,commit:j.journal_commit_ns??0,witness:j.witness_ns??0,
      sync:(j.sync?.fsync_ns??0)+(j.sync?.full_sync_ns??0)};
    if(j.insert_start!==undefined||j.insert_end!==undefined){
      assert.ok(j.lookup_end<=j.insert_start&&j.insert_start<=j.insert_end&&j.insert_end<=j.return);
      h.insert=j.insert_end-j.insert_start;
    }
    assert.ok(h.sync<=h.commit&&h.queue+h.commit+h.witness<=h.insert,'nested insert marks exceed insert');
    for(const k of ['insert','queue','commit','witness','sync'])parts[k]+=h[k];
    holds.push({...h,contractLoNS:o.Done-p.HTTP+j.slot_end,contractHiNS:o.Start+j.return});
  }
  for(const w of o.Probe.Waits??[]){
    assert.ok(nn(w.start)&&nn(w.end)&&w.start<=w.end);
    windows.push([w.start,w.end]);
    parts.paused+=w.end-w.start;
  }
  windows.sort((a,b)=>a[0]-b[0]);
  assert.ok(windows.every((w,i)=>i===0||windows[i-1][1]<=w[0]),'overlapping attempt/pause clocks');
  assert.ok(Object.values(parts).every(nn)&&subtotal+parts.paused<=p.Receipt,'receipt interval accounting');
  parts.receiptOther=p.Receipt-parts.permit-parts.stripe-parts.fence-parts.lookup-parts.insert-parts.paused;
  assert.ok(nn(parts.receiptOther));
  return {parts,holds};
}

const waves={};
for(const [i,r] of rows.entries()){
  const seed=i<4?208593690:1469792172, policy=names[i<4?i:7-i], trace=policy.includes('trace');
  assert.equal(r.Seed,seed);assert.equal(r.Policy,policy);assert.equal(r.Profile,trace);
  assert.equal(r.Replayed,960);assert.equal(r.CadenceMS,50);assert.equal(r.AfterIdle.enabled,false);
  assert.equal(r.Offers.length,4*(240+600+72+10));
  const serving={},samples=[],holderAttempts=[];
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);
    assert.equal(xs.length,count*4);
    const ages=[];
    let late=0, delivered=0;
    const missed=[];
    for(const [idx,o] of xs.entries()){
      const b=Math.floor(idx/count),j=idx%count,burst=b%2===1;
      const expected=op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
        :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
        :op==='audit'?Math.floor(j/3)*250+3:j*500+495;
      assert.equal(o.Offer,(b*6000+expected)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      const age=o.Done-o.Offer;ages.push(age);
      if(o.Code!==200||age>budget*1e6){late++;missed.push(o.Offer);}
      if(o.Code===200){
        delivered++;
        if(op==='audit'||op==='recall'){
          assert.ok(o.Journal&&nn(o.ClientNS)&&o.FirstByteNS>0&&o.FirstByteNS<=o.ClientNS);
          assert.equal(o.Probe!==null,trace);
          if(trace){
            const {parts,holds}=observe(o);
            assert.ok(holds.length>0);
            for(const h of holds)holderAttempts.push({id:o.ID,offerNS:o.Offer,...h});
            if(op==='recall')samples.push({age,parts});
          }
        }
      }
    }
    serving[op]={delivered,late,p99NS:pct(ages,.99),firstMissNS:missed.length?Math.min(...missed):null};
  }
  assert.equal(r.Replayed,serving.capture.delivered);
  assert.equal(r.LiveJournals,serving.recall.delivered+serving.audit.delivered+2);
  const q=r.Background,finishes=q.LabCompleteAgeNS??[],starts=q.LabDispatchAgeNS??[];
  const nominations=q.dropped_total+q.enqueued_total+q.deduplicated_total;
  assert.equal(nominations,serving.recall.delivered+serving.audit.delivered+1);
  assert.ok(q.enabled&&q.capacity===8&&q.LabGraphHits>=r.LiveJournals-1&&q.LabJournalAcquired>=r.LiveJournals-1);
  assert.equal(q.LabJournalPeak,2);
  assert.ok(starts.length<=q.LabTicks&&starts.length===q.completed_total+q.stale_total+q.failed_total+q.running);
  assert.equal(finishes.length,q.completed_total);
  if(policy.includes('off'))assert.ok(q.LabTicks===0&&starts.length===0&&q.dropped_total===nominations);
  const top=samples.sort((a,b)=>b.age-a.age).slice(0,24);
  const median=top.length?Object.fromEntries(Object.keys(top[0].parts).map(k=>[k,pct(top.map(o=>o.parts[k]),.5)])):null;
  const holders=holderAttempts.sort((a,b)=>b.duration-a.duration);
  // Inner window of each measured attempt, using only client containment rather
  // than assuming synchronized process start clocks. Post-hoc diagnostic bin.
  const lo=14e9,hi=18e9;
  const innerHeldNS=sum(holders.map(h=>Math.max(0,Math.min(hi,h.contractHiNS)-Math.max(lo,h.contractLoNS))));
  (waves[seed]??={})[policy]={serving,replayed:r.Replayed,journals:r.LiveJournals,
    timely:finishes.filter(a=>a<=1e9).length,completed:finishes.length,nominations,
    slowest24Median:median,largestHolders:holders.slice(0,5),holderP99NS:pct(holders.map(h=>h.duration),.99),
    innerMeasuredHoldFraction14to18:trace?innerHeldNS/(2*(hi-lo)):null};
}
const compare=(c,t)=>Object.fromEntries(ops.map(k=>[k,t.serving[k].late<=c.serving[k].late&&t.serving[k].p99NS<=1.05*c.serving[k].p99NS]));
const perturbation=Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,{
  off:compare(z[names[0]],z[names[2]]),wake:compare(z[names[1]],z[names[3]])
}]));
console.log(JSON.stringify({waves,perturbation},null,2));
