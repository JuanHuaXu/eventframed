import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2];
const q=xs=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(.99*xs.length)-1]:null;
const timely=xs=>xs.filter(x=>x<=100000).length;
const pairs=[];
for(const build of ['ordinary','race']){
 let raw;
 try{raw=readFileSync(join(dir,build+'.txt'),'utf8')}
 catch(error){
  if(error.code!=='ENOENT')throw error;
  raw=gunzipSync(readFileSync(join(dir,build+'.txt.gz'))).toString('utf8');
 }
 assert(raw.includes('\nPASS\n'));
 const runs=raw.split('\n').flatMap(line=>{
  const at=line.indexOf('HANDLER_LOAD_RESULT ');
  return at<0?[]:[JSON.parse(line.slice(at+'HANDLER_LOAD_RESULT '.length))];
 });
 assert.equal(runs.length,4);
 assert.deepEqual(runs.map(r=>r.Mode),['native20-50','exact20-50','exact20-50','native20-50']);
 for(const [i,seed] of [2237,2269].entries()){
  const rate=i===0?100:200,n=4*rate;
  const arms=runs.slice(i*2,i*2+2).map(r=>{
   const exact=r.Mode.startsWith('exact'),w=r.Resumed,f=r.First;
   assert.equal(f.Rows,104);
   assert.equal(w.Rows,104+w.CaptureUS.length);
   assert.equal(w.CaptureUS.length+w.CaptureBusy,160);
   assert.equal(w.RecallOffers,n);
   assert.equal(Number(w.AuditSchedule),seed);
   assert.equal(w.AuditHydrate,'native');
   assert.equal(w.AuditPace,'20');
   assert.equal(w.AuditEarlyStarts+w.AuditEarlyDefers,0);
   assert.equal(w.LiveUS.length+w.LiveBusy+w.LiveConflicts,n/2);
   assert.equal(w.HistoryUS.length+w.HistoryBusy+w.HistoryConflicts,n/2);
   assert.equal(w.RecallUS.length,w.LiveUS.length+w.HistoryUS.length);
   assert.equal(w.VerifiedJournals,w.RecallUS.length);
   for(const x of [w,f]) {
    assert(Number.isInteger(x.ExactKeys)&&Number.isInteger(x.ExactRanks));
    if(exact)assert(x.ExactKeys>0&&x.ExactRanks>=x.RecallUS.length&&x.ExactKeys>=x.ExactRanks);
    else assert.equal(x.ExactKeys+x.ExactRanks,0);
    const a=x.Audit;
    assert.equal(a.queue_depth+a.running,0);
    assert.equal(a.enqueued_total,a.completed_total+a.stale_total+a.failed_total+(a.expired_total??0));
   }
   assert(r.ReadyUS>0&&r.AckUS>=r.ReadyUS);
   assert.equal(r.ResumedAudit.length,w.Audit.enqueued_total);
   let timelyAudits=0;
   for(const line of r.ResumedAudit){
    const m=/^LAB_AUDIT_AGE (completed|stale|failed|expired) (\d+) (\d+) (\d+)$/.exec(line);
    assert(m,line);
    if(m[1]==='completed'&&+m[4]<=25000)timelyAudits++;
   }
   return {exact,readyUS:r.ReadyUS,ackUS:r.AckUS,captureTimely:timely(w.CaptureUS),
    captureP99US:q(w.CaptureUS),recallP99US:q(w.RecallUS),historyTimely:timely(w.HistoryUS),
    liveTimely:timely(w.LiveUS),refused:w.RecallBusy,conflicts:w.Conflicts,verified:w.VerifiedJournals,
    timelyAudits,acceptedAudits:w.Audit.enqueued_total,exactKeys:w.ExactKeys,exactRanks:w.ExactRanks};
  }).toSorted((a,b)=>Number(a.exact)-Number(b.exact));
  assert(!arms[0].exact&&arms[1].exact);
  const [a,b]=arms;
  const absolute=b.captureTimely===160&&b.historyTimely===n/2&&b.liveTimely===n/2&&b.ackUS<=100000;
  const relative=b.captureTimely>=a.captureTimely&&b.historyTimely>=a.historyTimely&&
   b.liveTimely>=a.liveTimely&&b.recallP99US!==null&&a.recallP99US!==null&&
   b.recallP99US<=1.10*a.recallP99US&&b.ackUS<=1.10*a.ackUS&&b.timelyAudits>=.95*a.timelyAudits;
  pairs.push({build,seed,rate,arms,absolute,relative,pass:absolute&&relative});
 }
}
console.log(JSON.stringify({pairs,pass:pairs.every(p=>p.pass)},null,2));
