import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  const loads=[],backlogs=[];
  let handoff=0,builds=0, placedBefore, placedAfter, proof;
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  for(const line of log.split('\n')){
    if(line.includes('RESTART_TRACE')&&line.includes('LAB_IMAGE_HANDOFF hit ')) handoff++;
    if(line.includes('RESTART_TRACE')&&line.includes('LAB_IMAGE_BUILD ')) builds++;
    const batch=line.match(/^\s+LAB_RESTART_PHASE (publish-services|place-pending) (\d+)$/);
    if(batch){
      if(batch[1]==='publish-services')placedBefore=Number(batch[2]);
      else placedAfter=Number(batch[2]);
    }
    const exact=line.match(/BACKLOG_RECOVERED rows=(\d+) markers=retired exact_replay=true history=true/);
    if(exact)proof=Number(exact[1]);
    const restart=line.match(/BACKLOG_RESTART rows=(\d+) kill=SIGKILL bound_us=(\d+) ready_us=(\d+)$/);
    if(restart){
      const rows=Number(restart[1]),bound=Number(restart[2]),ready=Number(restart[3]);
      assert(rows===proof&&ready>=bound&&bound>=placedAfter&&placedAfter>=placedBefore);
      backlogs.push(rows);
      console.log(JSON.stringify({build,mode:'full-backlog',rows,boundMs:bound/1000,
        readyMs:ready/1000,drainMs:(placedAfter-placedBefore)/1000}));
      placedBefore=undefined;placedAfter=undefined;proof=undefined;
    }
    const load=line.match(/PLACEMENT_RESTART_LOAD (.+)$/);
    if(!load)continue;
    const x=JSON.parse(load[1]);
    loads.push(x.Arm);
    assert(handoff===1&&builds===0);
    handoff=0;builds=0;
    assert.deepEqual(x.Writes.map(w=>w.Index),Array.from({length:96},(_,i)=>i));
    assert.deepEqual(x.Samples.map(w=>w.Index),Array.from({length:400},(_,i)=>i));
    assert(x.Samples.filter(w=>w.Status===200).every(w=>w.Valid));
    const acks=x.Writes.filter(w=>w.Status===200);
    assert(acks.every(w=>w.Ack)&&acks.length===x.RetiredWrites&&acks.length===x.DuplicateWrites);
    const capture=acks.filter(w=>w.ElapsedUS<100000).length;
    const recall=x.Samples.filter(w=>w.Status===200&&w.Valid&&w.ElapsedUS<100000).length;
    console.log(JSON.stringify({build,mode:'jittered-load',arm:x.Arm,capture,acked:acks.length,recall,
      catchup:x.CatchupImages,unreadyMs:x.UnreadyToReadyUS/1000,exitToReadyMs:x.ExitToReadyUS/1000,
      pass:capture===96&&recall>=396&&x.CatchupImages<=8}));
  }
  assert.deepEqual(loads,['four','eight','eight','four']);
  assert.deepEqual(backlogs,[4,8,8,4]);
}
