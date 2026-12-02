import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for(const build of ['ordinary','race']){
  const lines=readFileSync(join(process.argv[2],build+'.txt'),'utf8').split('\n');
  const rows=[];
  let row;
  for(const line of lines){
    const arm=line.match(/^=== RUN\s+TestResearchFullBacklogRestart\/(eight|twelve)-\d+$/);
    if(arm){
      row={build,arm:arm[1],outcome:'aborted',peakImages:0};
      rows.push(row);
    }
    if(!row)continue;
    const kill=line.match(/HEADROOM_KILLED rows=(8|12)$/);
    if(kill)row.killedWith=+kill[1];
    const recovered=line.match(/BACKLOG_RECOVERED rows=(8|12) markers=retired exact_replay=true history=true/);
    if(recovered)row.recovered=+recovered[1];
    const report=line.match(/(HEADROOM_REPLAY_FAILURE|RESUMED_MIXED_LOAD) (.+)$/);
    if(report){
      const run=JSON.parse(report[2]), w=run.Resumed??run;
      const capture=w.Capture.filter(c=>c.Ack);
      const recall=w.Recall.filter(c=>c.Valid&&c.ElapsedUS<100000);
      const offered=w.Capture.length;
      assert(offered===96||offered===160);
      row.outcome=run.Resumed?'completed':'replay_failed';
      if(run.First){
        row.firstCapture=run.First.Capture.filter(x=>x.Ack&&x.ElapsedUS<100000).length;
        row.exitToReadyMs=run.First.ExitToReadyUS/1000;
        const a=run.First.Capture.filter(x=>x.Ack).map(x=>x.FinishedUS);
        if(a.length)row.exitToFirstFreshAckMs=row.exitToReadyMs+Math.min(...a)/1000;
      }
      row.wave={offered,acks:capture.length,timely:capture.filter(c=>c.ElapsedUS<100000).length,
        recallTimely:recall.length,retiredWitness:w.Retired,replayWitness:w.Replayed,
        faults:Object.fromEntries([...new Set(w.Capture.filter(c=>!c.Ack).map(c=>c.Fault))].map(f=>
          [f,w.Capture.filter(c=>!c.Ack&&c.Fault===f).length])),
        windows:Array.from({length:Math.ceil(offered/40)},(_,i)=>{
          const window=w.Capture.slice(i*40,(i+1)*40);
          return {offered:window.length,acks:window.filter(c=>c.Ack).length,timely:window.filter(c=>c.Ack&&c.ElapsedUS<100000).length};
        })};
    }
    if(line.includes('unexpected duplicate response for')&&line.includes('response '))row.replayError=line.trim();
    const image=line.match(/LAB_COMPACT active (\d+)$/);
    if(image)row.peakImages=Math.max(row.peakImages,+image[1]);
    if(line.trim().startsWith('{')&&line.includes('"level":"ERROR"')){
      const x=JSON.parse(line.trim());
      (row.childErrors??=[]).push({msg:x.msg,error:x.error,stage:x.stage});
    }
    if(/^=== RUN/.test(line)&&!line.includes('TestResearchFullBacklogRestart/'))row=undefined;
  }
  assert.deepEqual(rows.map(r=>r.arm),['eight','twelve','twelve','eight']);
  for(const r of rows)console.log(JSON.stringify(r));
}
