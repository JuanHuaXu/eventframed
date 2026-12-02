import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const arms = ['two','four-pair','four-batch','four-batch','four-pair','two'];
const indices = n => Array.from({length:n}, (_,i)=>i);
for (const build of ['ordinary','race']) {
  const log = readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  for (const test of ['ViewMemoGuard','PlacementRestartLoad','PlacementDrainCrash','ReceiptRollbackGuard','PristineHandoffGuard','PairReclaimResume']) {
    assert(log.includes('--- PASS: TestResearch'+test));
  }
  assert(/^PASS$/m.test(log) && !/WARNING: DATA RACE/.test(log));
  let steps=[], waits=[], seen=[], memoHits=0, warm=0, cold=0;
  for (const line of log.split('\n')) {
    const p=line.match(/PRESSURE_TRACE \S+ (\{.*\})$/);
    if (p) {
      const step=JSON.parse(p[1]);
      if (step.msg==='placement step sample' && step.rows>0) steps.push(step);
      if (step.msg==='capture capacity wait') waits.push(step);
    }
    if (line.includes('RESTART_TRACE')) {
      memoHits+=Number(line.match(/LAB_VIEW_MEMO hits=(\d+)/)?.[1]??0);
      if (line.includes('LAB_IMAGE_HANDOFF hit ')) warm++;
      if (line.includes('LAB_IMAGE_BUILD ')) cold++;
    }
    const r=line.match(/PLACEMENT_RESTART_LOAD (.+)$/);
    if (!r) continue;
    const x=JSON.parse(r[1]);
    seen.push(x.Arm);
    assert(warm===1 && cold===0 && memoHits>0);
    assert.deepEqual(x.Writes.map(w=>w.Index), indices(96));
    assert.deepEqual(x.Samples.map(w=>w.Index), indices(400));
    assert(x.Samples.filter(w=>w.Status===200).every(w=>w.Valid));
    const ok=x.Writes.filter(w=>w.Status===200);
    assert(ok.every(w=>w.Ack) && x.RetiredWrites===ok.length && x.DuplicateWrites===ok.length);
    const start=x.ReleaseWallNS/1e6;
    const timed=steps.filter(e=>Date.parse(e.time)>=start && Date.parse(e.time)<=start+2475);
    const sizes={};
    for (const step of timed) sizes[step.rows]=(sizes[step.rows]??0)+1;
    const waitResults={}, faults={};
    for (const w of waits.filter(e=>Date.parse(e.time)>=start && Date.parse(e.time)<=start+2475)) {
      waitResults[w.result]=(waitResults[w.result]??0)+1;
    }
    for (const w of x.Writes.filter(e=>e.Status!==200)) {
      const key=eFault(w);
      faults[key]=(faults[key]??0)+1;
    }
    assert(x.Arm==='four-batch' || !steps.some(e=>e.rows>2));
    const capture=ok.filter(w=>w.ElapsedUS<100000).length;
    const recall=x.Samples.filter(w=>w.Valid&&w.Status===200&&w.ElapsedUS<100000).length;
    console.log(JSON.stringify({build,arm:x.Arm,capture,acked:ok.length,recall,sizes,waitResults,faults,
      allFourBatches:steps.filter(e=>e.rows===4).length,
      exitToReadyMs:x.ExitToReadyUS/1000,unreadyMs:x.UnreadyToReadyUS/1000,catchup:x.CatchupImages,
      pass:capture===96&&recall>=396&&x.CatchupImages<=8}));
    steps=[];waits=[];memoHits=0;warm=0;cold=0;
  }
  assert.deepEqual(seen,arms);
}

function eFault(w) {
  return w.Fault || String(w.Status);
}
