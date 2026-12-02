import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const tuning=process.argv[3]==='cutoff';
const order=tuning?['both','cutoff','cutoff','both']:['serial','batch','both','both','batch','serial'];
const q=(xs,p)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*p)-1]/1000:null;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const runs=[...log.matchAll(/REPEATED_ARCHIVE_LOAD (.+)$/gm)].map(x=>JSON.parse(x[1]));
  assert.deepEqual(runs.map(r=>r.Mode),order);
  for(const r of runs){
    assert.equal(r.CaptureUS.length+r.BusyCapture,160);
    assert.equal(r.RecallUS.length+r.BusyRecall,400);
    assert.equal(r.AuditUS.length,r.AcceptedAudits);
    assert.equal(r.AuditDemand,50);
    assert.equal(r.CycleUS.length,r.Archives);
    assert(r.PeakPaths<=16);
    assert.equal(r.Rows,r.CaptureUS.length+8);
    assert(r.Cycles.every(c=>c.Adopted===(['both','cutoff'].includes(r.Mode)?1:0)));
    const skipped=r.SkippedPaths??0;
    assert(r.Mode==='cutoff'?skipped>0:skipped===0);
    console.log(JSON.stringify({build,mode:r.Mode,rows:r.Rows,cycles:r.Archives,peakPaths:r.PeakPaths,
      busyCapture:r.BusyCapture,lateCapture:r.CaptureUS.filter(x=>x>=100000).length,
      timelyCapture:r.CaptureUS.filter(x=>x<100000).length,
      captureAckP99Ms:q(r.CaptureUS,.99),timelyRecall:r.RecallUS.filter(x=>x<100000).length,
      busyRecall:r.BusyRecall,recallP99Ms:q(r.RecallUS,.99),auditAccepted:r.AcceptedAudits,auditDemand:r.AuditDemand,
      auditAgeP95Ms:q(r.AuditUS,.95),cycleP50Ms:q(r.CycleUS,.5),cycleP95Ms:q(r.CycleUS,.95),
      prepP50Ms:q(r.Cycles.map(c=>c.PrepUS),.5),reopenMs:r.ReopenUS/1000,skippedPaths:skipped}));
  }
}
