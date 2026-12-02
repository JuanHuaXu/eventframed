import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const idx=n=>Array.from({length:n},(_,i)=>i);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const p95=xs=>xs.toSorted((a,b)=>a-b)[Math.ceil(.95*xs.length)-1]/1000;
function wave(result,previous){
  assert.deepEqual(result.Capture.map(x=>x.Index),idx(96));
  assert.deepEqual(result.Recall.map(x=>x.Index),idx(400));
  assert(result.Capture.filter(x=>x.Status===200).every(x=>x.Ack));
  assert(result.Recall.filter(x=>x.Status===200).every(x=>x.Valid));
  const ack=result.Capture.filter(x=>x.Status===200&&x.Ack);
  assert(ack.length===result.Retired&&ack.length===result.Replayed);
  assert.equal(result.TerminalSizes.length,result.CatchupImages);
  assert(result.TerminalSizes.every(n=>n>=1&&n<=16));
  assert.equal(sum(result.TerminalSizes),previous+ack.length);
  const capture=ack.filter(x=>x.ElapsedUS<100000).length;
  const recall=result.Recall.filter(x=>x.Status===200&&x.Valid&&x.ElapsedUS<100000).length;
  return {capture,recall,acks:ack.length,deadlinePass:capture===96&&recall>=396,
    rows:sum(result.TerminalSizes),images:result.CatchupImages,sizes:result.TerminalSizes,
    minimumImages:Math.ceil(sum(result.TerminalSizes)/16),readyWall:result.ReadyWall};
}
function placements(steps,start){
  const t=Date.parse(start), observed=steps.filter(s=>Date.parse(s.time)>=t&&Date.parse(s.time)<t+2475);
  const phaseUS={};
  for(const s of observed)for(const [name,us] of Object.entries(s.us))phaseUS[name]=(phaseUS[name]??0)+us;
  return {steps:observed.length,rows:sum(observed.map(s=>s.rows)),
    phaseMs:Object.fromEntries(Object.entries(phaseUS).map(([k,v])=>[k,v/1000]))};
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  for(const test of ['FullBacklogRestart','IdleRaggedCrash','PlacementDrainCrash','ReceiptRollbackGuard','PristineHandoffGuard','PairReclaimResume'])
    assert(log.includes('--- PASS: TestResearch'+test));
  const seen=[];
  let active=[],fallbacks=[],audits=[],steps=[],shutdown,recovered=false;
  for(const line of log.split('\n')){
    const act=line.match(/LAB_COMPACT active (\d+)$/);
    if(act)active.push(Number(act[1]));
    const fallback=line.match(/LAB_IDLE_RAGGED (\d+) (\d+)$/);
    if(fallback)fallbacks.push(fallback.slice(1).map(Number));
    const audit=line.match(/LAB_AUDIT_AGE completed \d+ \d+ (\d+)$/);
    if(audit)audits.push(Number(audit[1]));
    if(line.includes('"msg":"segmented audit shutdown"')&&line.trim().startsWith('{'))shutdown=JSON.parse(line.trim());
    if(line.includes('"msg":"placement step sample"')&&line.trim().startsWith('{')){
      const s=JSON.parse(line.trim());
      if(s.rows>0)steps.push(s);
    }
    if(line.includes('BACKLOG_RECOVERED rows=8 markers=retired exact_replay=true history=true'))recovered=true;
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]);
    assert(recovered&&active.length>0&&audits.length>0);
    assert.equal(shutdown?.completed,audits.length);
    assert(fallbacks.every(([a,b])=>a>=2&&b>=a&&a+b<=16));
    if(First.Arm==='staged')assert.equal(fallbacks.length,0);
    const first=wave(First,8),resumed=wave(Resumed,first.rows);
    first.placement=placements(steps,First.ReadyWall);
    resumed.placement=placements(steps,Resumed.ReadyWall);
    assert(first.placement.steps>0&&resumed.placement.steps>0);
    const peak=Math.max(...active);
    const activeCapPass=peak<=20&&first.images<=20&&resumed.images<=20;
    console.log(JSON.stringify({build,arm:First.Arm,exitToReadyMs:First.ExitToReadyUS/1000,first,resumed,
      peakActiveImages:peak,stepsAtCap:active.filter(n=>n===20).length,activeCapPass,fallbacks,
      audit:{accepted:shutdown.accepted,completed:shutdown.completed,failed:shutdown.failed,
        stale:shutdown.stale,dropped:shutdown.dropped,p95AgeMs:p95(audits),maxAgeMs:Math.max(...audits)/1000},
      pass:first.deadlinePass&&resumed.deadlinePass&&activeCapPass}));
    seen.push(First.Arm);
    active=[];fallbacks=[];audits=[];steps=[];shutdown=undefined;recovered=false;
  }
  assert.deepEqual(seen,['staged','ragged','ragged','staged']);
}
