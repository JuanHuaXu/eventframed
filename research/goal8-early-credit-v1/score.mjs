import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const expected=['four','eight','early','early','eight','four'];
const indices=n=>Array.from({length:n},(_,i)=>i);
for(const build of ['ordinary','race']){
  const guard=readFileSync(join(process.argv[2],'guards-'+build+'.txt'),'utf8');
  assert(/^PASS$/m.test(guard)&&!/WARNING: DATA RACE/.test(guard));
  assert(guard.includes('EARLY_CREDIT_GUARD publish_required=true hard_physical=8 logical=4 exact_old_and_new=true'));
  assert.equal((guard.match(/FOUR_RECLAIM_CUT \S+ SIGKILL/g)??[]).length,6);
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const seen=[];
  let credits=[], handoff=0, cold=0, memo=0, four=0;
  for(const line of log.split('\n')){
    if(line.includes('RESTART_TRACE')){
      if(line.includes('LAB_IMAGE_HANDOFF hit '))handoff++;
      if(line.includes('LAB_IMAGE_BUILD '))cold++;
      memo+=Number(line.match(/LAB_VIEW_MEMO hits=(\d+)/)?.[1]??0);
      const match=line.match(/LAB_EARLY_CREDIT (\d+)$/);
      if(match)credits.push(Number(match[1]));
    }
    const step=line.match(/PRESSURE_TRACE \S+ (\{.*\})$/);
    if(step){
      const p=JSON.parse(step[1]);
      if(p.msg==='placement step sample'&&p.rows===4)four++;
    }
    const match=line.match(/PLACEMENT_RESTART_LOAD (.+)$/);
    if(!match)continue;
    const x=JSON.parse(match[1]);
    seen.push(x.Arm);
    assert(handoff===1&&cold===0&&memo>0);
    assert.equal(credits.length,x.Arm==='early'?1:0);
    assert.deepEqual(x.Writes.map(w=>w.Index),indices(96));
    assert.deepEqual(x.Samples.map(w=>w.Index),indices(400));
    assert(x.Samples.filter(w=>w.Status===200).every(w=>w.Valid));
    const ack=x.Writes.filter(w=>w.Status===200);
    assert(ack.every(w=>w.Ack)&&ack.length===x.RetiredWrites&&ack.length===x.DuplicateWrites);
    const capture=ack.filter(w=>w.ElapsedUS<1e5).length;
    const recall=x.Samples.filter(w=>w.Valid&&w.Status===200&&w.ElapsedUS<1e5).length;
    const busy=x.Writes.filter(w=>w.Fault==='capture_busy').length;
    console.log(JSON.stringify({build,arm:x.Arm,capture,acked:ack.length,busy,recall,
      earlyCreditIntents:credits[0]??null,fourBatches:four,catchup:x.CatchupImages,
      exitToReadyMs:x.ExitToReadyUS/1000,unreadyMs:x.UnreadyToReadyUS/1000,
      pass:capture===96&&recall>=396&&x.CatchupImages<=8}));
    credits=[];handoff=0;cold=0;memo=0;four=0;
  }
  assert.deepEqual(seen,expected);
}
