import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const indices=n=>Array.from({length:n},(_,i)=>i);
const isCapture=x=>x.Status===200&&x.Ack;
const isRecall=x=>x.Status===200&&x.Valid;
const count=(rows,ok)=>({
  total:rows.length, successful:rows.filter(ok).length,
  timely:rows.filter(x=>ok(x)&&x.ElapsedUS<100000).length,
});
const percentile=(x,p)=>x.toSorted((a,b)=>a-b)[Math.ceil(x.length*p)-1]/1000;
function time(s){
  const m=s.match(/^(.*?)(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})$/);
  assert(m,s);
  const sec=Date.parse(m[1]+m[3]);
  assert(Number.isFinite(sec),s);
  return BigInt(sec)*1000n+BigInt((m[2]??'').padEnd(6,'0').slice(0,6));
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  for(const test of ['FullBacklogRestart','PlacementDrainCrash','ReceiptRollbackGuard','PristineHandoffGuard','PairReclaimResume'])
    assert(log.includes('--- PASS: TestResearch'+test));
  const arms=[];
  let lastOldPlacement, recovered=false, shutdown, ages=[], statuses={};
  for(const l of log.split('\n')){
    const raw=l.trim();
    if(raw.startsWith('{')){
      const row=JSON.parse(raw);
      if(row.msg==='placement step sample'&&row.rows>0&&row.revision<=8&&row.revision+row.rows-1>=8)
        lastOldPlacement=time(row.time);
      if(row.msg==='segmented audit shutdown')shutdown=row;
    }
    const audit=l.match(/LAB_AUDIT_AGE (\w+) (\d+) (\d+) (\d+)$/);
    if(audit){
      statuses[audit[1]]=(statuses[audit[1]]??0)+1;
      if(audit[1]==='completed')ages.push(Number(audit[4]));
    }
    if(l.includes('BACKLOG_RECOVERED rows=8 markers=retired exact_replay=true history=true'))recovered=true;
    const m=l.match(/STAGED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const x=JSON.parse(m[1]);
    arms.push(x.Arm);
    assert(recovered&&lastOldPlacement!==undefined&&shutdown&&shutdown.accepted>0&&ages.length>0);
    assert.equal(ages.length,shutdown.completed);
    assert.deepEqual(x.Capture.map(w=>w.Index),indices(96));
    assert.deepEqual(x.Recall.map(w=>w.Index),indices(400));
    assert(x.Recall.filter(w=>w.Status===200).every(w=>w.Valid));
    assert(x.Capture.filter(w=>w.Status===200).every(w=>w.Ack));
    const capture=count(x.Capture,isCapture),recall=count(x.Recall,isRecall);
    assert(capture.successful===x.Replayed&&x.Replayed===x.Retired);
    const signedCatchupUS=Number(lastOldPlacement-time(x.ReadyWall));
    assert(x.Arm==='staged'?signedCatchupUS>0:signedCatchupUS<=0);
    const catchupUS=Math.max(0,signedCatchupUS);
    const jitter=[0,-9,8,-6,11,-4,-7,7];
    const captureEarly=count(x.Capture.filter(w=>1000*(25*w.Index+jitter[w.Index%8])<catchupUS),isCapture);
    const recallEarly=count(x.Recall.filter(w=>10000*w.Index<catchupUS),isRecall);
    const firstAck=x.Capture.filter(isCapture).map(w=>w.ElapsedUS+1000*(25*w.Index+jitter[w.Index%8]));
    console.log(JSON.stringify({build,arm:x.Arm,exitToReadyMs:x.ExitToReadyUS/1000,
      exitToFirstAckMs:(x.ExitToReadyUS+Math.min(...firstAck))/1000,
      catchupAfterReadyMs:catchupUS/1000,capture,recall,captureEarly,recallEarly,
      audits:{accepted:shutdown.accepted,completed:shutdown.completed,stale:shutdown.stale,
        failed:shutdown.failed,dropped:shutdown.dropped,loggedStatuses:statuses,p95AgeMs:percentile(ages,.95),maxAgeMs:Math.max(...ages)/1000},
      catchupImages:x.CatchupImages,pass:capture.timely===96&&recall.timely>=396&&x.CatchupImages<=8}));
    lastOldPlacement=undefined;recovered=false;shutdown=undefined;ages=[];statuses={};
  }
  assert.deepEqual(arms,['full','staged','staged','full']);
}
