import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];
const sequence=[...arms,...arms.toReversed()];
const q=(xs,p)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*p)-1]/1000:null;
const timely=xs=>xs.filter(x=>x<100000).length;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const rows=[...log.matchAll(/HANDLER_LOAD_RESULT (.+)$/gm)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(rows.map(r=>r.Mode),sequence);
  const stats=rows.map(({Mode,First,Resumed:r,ReadyUS,AckUS,ResumedAudit:ages},i)=>{
    assert.equal(First.Rows,104);
    assert(ReadyUS>0&&AckUS>=ReadyUS&&r.PeakPaths<=21);
    assert.equal(r.Rows,104+r.CaptureUS.length);
    assert.equal(r.CaptureUS.length+r.CaptureBusy,160);
    assert.equal(r.RecallUS.length+r.RecallBusy+r.Conflicts,400);
    assert.equal(r.VerifiedJournals,r.RecallUS.length);
    assert.equal(r.HistoryConflicts,0);
    const byStatus={completed:[],stale:[],failed:[]};
    for(const line of ages){
      const m=line.match(/^LAB_AUDIT_AGE (completed|stale|failed) (\d+) (\d+) (\d+)$/);
      assert(m,line);
      assert(Math.abs(+m[2]+ +m[3]- +m[4])<=2,line);
      byStatus[m[1]].push(+m[4]);
    }
    assert.equal(ages.length,r.Audit.enqueued_total);
    for(const [type,xs] of Object.entries(byStatus))assert.equal(xs.length,r.Audit[type+'_total']);
    return {build,arm:Mode,block:i<4?1:2,ackMs:AckUS/1000,
      captureTimely:timely(r.CaptureUS),recallTimely:timely(r.RecallUS),
      captureBusy:r.CaptureBusy,recallBusy:r.RecallBusy,recallConflicts:r.Conflicts,
      captureP99:q(r.CaptureUS,.99),recallP99:q(r.RecallUS,.99),
      accepted:ages.length,completed:byStatus.completed.length,stale:byStatus.stale.length,
      failed:byStatus.failed.length,dropped:r.Audit.dropped_total,
      completedP95:q(byStatus.completed,.95),acceptedTerminalP95:q(Object.values(byStatus).flat(),.95),
      timelyAudits:byStatus.completed.filter(x=>x<=25000).length};
  });
  for(const v of stats){
    const base=stats.find(x=>x.block===v.block&&x.arm==='idle-exact');
    const screen=v.timelyAudits>base.timelyAudits&&v.captureTimely>=base.captureTimely&&
      v.recallTimely>=base.recallTimely&&v.recallP99!==null&&base.recallP99!==null&&
      v.recallP99<=1.1*base.recallP99&&v.ackMs<=1.1*base.ackMs&&v.failed===0;
    console.log(JSON.stringify({...v,ordinaryScreen:build==='ordinary'&&v!==base?screen:null}));
  }
}
