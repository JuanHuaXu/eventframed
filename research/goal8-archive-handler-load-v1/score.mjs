import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const p=(xs,q)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*q)-1]/1000:null;
const timely=xs=>xs.filter(x=>x<100000).length;
function wave(r,ages,offers){
  assert.equal(r.CaptureUS.length+r.CaptureBusy,offers);
  assert.equal(r.RecallUS.length+r.RecallBusy+r.Conflicts,400);
  assert.equal(r.LiveConflicts+r.HistoryConflicts,r.Conflicts);
  assert.equal(r.LiveUS.length+r.HistoryUS.length,r.RecallUS.length);
  assert.equal(r.VerifiedJournals,r.RecallUS.length);
  assert(r.PeakPaths<=21);
  const parsed=ages.map(line=>{
    const m=line.match(/^LAB_AUDIT_AGE (completed|stale|failed) \d+ \d+ (\d+)$/);
    assert(m,line);
    return {type:m[1],us:+m[2]};
  });
  const status=r.Audit;
  assert.equal(status.enqueued_total,parsed.length);
  const groups={};
  for(const type of ['completed','stale','failed']){
    const xs=parsed.filter(x=>x.type===type).map(x=>x.us);
    assert.equal(xs.length,status[type+'_total']);
    groups[type]={n:xs.length,ageP95Ms:p(xs,.95)};
  }
  return {captureAck:r.CaptureUS.length,captureTimely:timely(r.CaptureUS),captureP99Ms:p(r.CaptureUS,.99),
    recallPackets:r.RecallUS.length,recallTimely:timely(r.RecallUS),recallP99Ms:p(r.RecallUS,.99),
    historyTimely:timely(r.HistoryUS),historyP99Ms:p(r.HistoryUS,.99),
    liveTimely:timely(r.LiveUS),liveP99Ms:p(r.LiveUS,.99),
    liveConflicts:r.LiveConflicts,historyConflicts:r.HistoryConflicts,recallBusy:r.RecallBusy,
    audits:groups,auditDropped:status.dropped_total,auditDeduplicated:status.deduplicated_total,
    rows:r.Rows,archives:r.Archives,peakPaths:r.PeakPaths};
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const rows=[...log.matchAll(/HANDLER_LOAD_RESULT (.+)$/gm)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(rows.map(r=>r.Mode),['eager','staged','staged','eager']);
  for(const r of rows){
    assert.equal(r.First.Rows,104);
    assert(r.AckUS>=r.ReadyUS&&r.ReadyUS>0);
    console.log(JSON.stringify({build,mode:r.Mode,readyMs:r.ReadyUS/1000,ackMs:r.AckUS/1000,
     first:wave(r.First,r.FirstAudit,96),resumed:wave(r.Resumed,r.ResumedAudit,160)}));
  }
}
