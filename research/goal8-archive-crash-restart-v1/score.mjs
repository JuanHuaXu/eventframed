import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const rank=(xs,q)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*q)-1]/1000:null;
function wave(r,offers,mode){
  assert.equal(r.Mode,mode);
  assert.equal(r.CaptureUS.length+r.BusyCapture,offers);
  assert.equal(r.RecallUS.length+r.BusyRecall,400);
  assert.equal(r.AuditDemand,50);
  assert.equal(r.AcceptedAudits,r.AuditUS.length);
  assert.equal(r.Cycles.length,r.CycleUS.length);
  assert(r.Cycles.every(c=>c.Adopted===(mode==='cutoff'?1:0)));
  assert(r.SkippedPaths>0&&r.PeakPaths<=20);
  return {timelyCapture:r.CaptureUS.filter(x=>x<100000).length,busyCapture:r.BusyCapture,
    timelyRecall:r.RecallUS.filter(x=>x<100000).length,busyRecall:r.BusyRecall,
    captureP99Ms:rank(r.CaptureUS,.99),recallP99Ms:rank(r.RecallUS,.99),
    auditAccepted:r.AcceptedAudits,auditAgeP95Ms:rank(r.AuditUS,.95),
    cycles:r.Cycles.length,cycleP50Ms:rank(r.CycleUS,.5),cycleP95Ms:rank(r.CycleUS,.95),
    peakPaths:r.PeakPaths};
}
for(const build of ['ordinary','race']){
  const text=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(text)&&!/WARNING: DATA RACE/.test(text));
  const runs=[...text.matchAll(/ARCHIVE_CRASH_RESTART (.+)$/gm)].map(x=>JSON.parse(x[1]));
  assert.deepEqual(runs.map(r=>r.Mode),['cutoff','cutoffBatch','cutoffBatch','cutoff']);
  for(const r of runs){
    assert.equal(r.KillRows,104);
    assert.equal(r.Retiring,2);
    assert.equal(r.Recovered,104);
    assert.equal(r.FinalRows,104+r.Resumed.CaptureUS.length);
    assert(r.ExitToFirstAckUS>r.ExitToReadyUS);
    console.log(JSON.stringify({build,mode:r.Mode,first:wave(r.First,96,r.Mode),
      resumed:wave(r.Resumed,160,r.Mode),exitToReadyMs:r.ExitToReadyUS/1000,
      exitToFirstAckMs:r.ExitToFirstAckUS/1000,finalReopenMs:r.FinalReopenUS/1000,rows:r.FinalRows}));
  }
}
