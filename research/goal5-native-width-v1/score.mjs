import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2], q=(xs,f)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(f*xs.length)-1]:null;
const within=xs=>xs.filter(x=>x<=100000).length;
const summarize=xs=>({n:xs.length,median:q(xs,.5),p99:q(xs,.99)});
const numbers=(xs,k)=>xs.map(p=>p.Trace[k]??0);
function phases(ps){
 return {
  dispatch:summarize(ps.map(p=>p.OfferUS-p.HandlerUS)),
  handler:summarize(ps.map(p=>p.HandlerUS)),
  pin:summarize(numbers(ps,'pin')),
  nomination:summarize(numbers(ps,'nomination')),
  journal:summarize(numbers(ps,'journal')),
  journalWait:summarize(numbers(ps,'journalWait')),
  journalInsert:summarize(numbers(ps,'journalInsert')),
  staleWork:summarize(numbers(ps,'staleWork')),
  lateBeforeDispatch:ps.filter(p=>p.OfferUS-p.HandlerUS>100000).length,
 };
}
const order=[3,4,6,4,6,3,6,3,4], pairs=[];
for(const build of ['ordinary','race']){
 let raw;
 try{raw=readFileSync(join(dir,build+'.txt'),'utf8');}
 catch(error){
  if(error.code!=='ENOENT')throw error;
  raw=gunzipSync(readFileSync(join(dir,build+'.txt.gz'))).toString('utf8');
 }
 assert(raw.includes('\nPASS\n'));
 const rows=raw.split('\n').flatMap(l=>l.includes('HANDLER_LOAD_RESULT ')?[JSON.parse(l.split('HANDLER_LOAD_RESULT ')[1])]:[]);
 assert.deepEqual(rows.map(r=>r.Mode),order.map(n=>'exact'+n+'-50'));
 for(const [i,seed] of [2683,2699,2711].entries()){
  const arms=rows.slice(i*3,i*3+3).map(r=>{
   const w=r.Resumed,f=r.First,width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);
   assert.equal(w.AuditSchedule,String(seed)); assert.equal(w.RecallWidth,width); assert.equal(f.RecallWidth,3);
   assert.equal(f.Rows,104); assert.equal(w.Rows,104+w.CaptureUS.length);
   assert.equal(w.CaptureUS.length+w.CaptureBusy,160); assert.equal(w.RecallOffers,800);
   assert.equal(w.LiveUS.length+w.LiveBusy+w.LiveConflicts,400);
   assert.equal(w.HistoryUS.length+w.HistoryBusy+w.HistoryConflicts,400);
   assert.equal(w.RecallUS.length,w.LiveUS.length+w.HistoryUS.length);
   assert.equal(w.VerifiedJournals,w.RecallUS.length);
   assert.equal(w.AuditHydrate,'native');assert.equal(w.AuditPace,'12');assert.equal(w.AuditExpiry,'1');
   assert.equal(w.AuditCut,'full');assert.equal(w.AuditSlotLimit,2);
   for(const x of [w,f]){
    assert(x.ExactKeys>0&&x.ExactRanks>=x.RecallUS.length&&x.ExactKeys>=x.ExactRanks);
    const a=x.Audit;assert.equal(a.queue_depth+a.running+x.AuditSlotLeft,0);
    assert.equal(x.AuditOffers,a.enqueued_total+a.deduplicated_total+a.dropped_total);
    assert.equal(a.enqueued_total,a.completed_total+a.stale_total+a.failed_total+a.expired_total);
   }
   assert(r.ReadyUS>0&&r.AckUS>=r.ReadyUS);
   assert.equal(r.ResumedAudit.length,w.Audit.enqueued_total);
   let timelyAudits=0,expired=0;
   for(const line of r.ResumedAudit){
    const m=/^LAB_AUDIT_AGE (completed|stale|failed|expired) (\d+) (\d+) (\d+)$/.exec(line);
    assert(m,line);
    if(m[1]==='completed'&&+m[4]<=25000)timelyAudits++;
    if(m[1]==='expired'){assert(+m[2]>=25000&&+m[3]===0&&m[2]===m[4]);expired++;}
   }
   assert.equal(expired,w.Audit.expired_total);
   const packets=w.Profiles.filter(p=>p.Result==='packet');
   assert.deepEqual(packets.map(p=>p.OfferUS).toSorted((a,b)=>a-b),w.RecallUS.toSorted((a,b)=>a-b));
   assert.equal(w.Profiles.length+w.LiveBusy+w.HistoryBusy,800);
   for(const p of w.Profiles)assert(p.OfferUS>=p.HandlerUS&&p.HandlerUS>=0&&p.Trace.pins>0);
   return {width,captureTimely:within(w.CaptureUS),liveTimely:within(w.LiveUS),historyTimely:within(w.HistoryUS),
    busy:w.LiveBusy+w.HistoryBusy,conflicts:w.LiveConflicts+w.HistoryConflicts,readyUS:r.ReadyUS,ackUS:r.AckUS,
    recallP99:q(w.RecallUS,.99),captureP99:q(w.CaptureUS,.99),timelyAudits,expired,slotRefused:w.AuditSlotRefused,
    history:phases(packets.filter(p=>!p.Live)),live:phases(packets.filter(p=>p.Live)),
    late:phases(packets.filter(p=>p.OfferUS>100000))};
  }).sort((a,b)=>a.width-b.width);
  const [a,...variants]=arms;
  const gates=variants.map(b=>{
   const absolute=b.captureTimely===160&&b.liveTimely===400&&b.historyTimely===400&&b.ackUS<=100000;
   const relative=b.captureTimely>=a.captureTimely&&b.liveTimely>=a.liveTimely&&b.historyTimely>=a.historyTimely
    &&b.recallP99<=1.1*a.recallP99&&b.captureP99<=1.1*a.captureP99&&b.ackUS<=1.1*a.ackUS&&b.timelyAudits>=.95*a.timelyAudits;
   return {width:b.width,absolute,relative,pass:absolute&&relative};
  });
  pairs.push({build,seed,arms,gates});
 }
}
console.log(JSON.stringify({pairs},null,2));
