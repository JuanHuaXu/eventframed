import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=new URL('../goal8-resumed-load-v1/score.mjs',import.meta.url);
let code=readFileSync(source,'utf8');
for(const [a,b] of [
  ['function wave(result,previous){','function wave(result,previous,offered){'],
  ['idx(96)','idx(offered)'],
  ['const capture=ack.filter(x=>x.ElapsedUS<100000).length;', `const capture=ack.filter(x=>x.ElapsedUS<100000).length;
  assert(ack.length>0&&ack.every(x=>x.FinishedUS>=0));
  const firstAckFromReadyMs=Math.min(...ack.map(x=>x.FinishedUS))/1000;
  const windows=idx(Math.ceil(offered/40)).map(i=>{
    const slice=result.Capture.slice(i*40,(i+1)*40);
    return {offered:slice.length,ack:slice.filter(x=>x.Ack).length,timely:slice.filter(x=>x.Ack&&x.ElapsedUS<100000).length};
  });`],
  ['deadlinePass:capture===96','firstAckFromReadyMs,windows,deadlinePass:capture===offered'],
  ["    if(line.includes('BACKLOG_RECOVERED rows=8 markers=retired exact_replay=true history=true'))recovered=true;", `    const backlog=line.match(/BACKLOG_RECOVERED rows=(8|12) markers=retired exact_replay=true history=true/);
    if(backlog)recovered=+backlog[1];`],
  ['const first=wave(First,8),resumed=wave(Resumed,first.rows);', `const backlogRows=First.Arm==='twelve'?12:8;
    assert.equal(recovered,backlogRows);
    const first=wave(First,backlogRows,96),resumed=wave(Resumed,first.rows,160);`],
  ['function placements(steps,start){','function placements(steps,start,duration){'],
  ['t+2475','t+duration'],
  ['placements(steps,First.ReadyWall)','placements(steps,First.ReadyWall,2475)'],
  ['placements(steps,Resumed.ReadyWall)','placements(steps,Resumed.ReadyWall,4000)'],
  ['arm:First.Arm,exitToReadyMs:First.ExitToReadyUS/1000,first,resumed,','arm:First.Arm,backlogRows,exitToReadyMs:First.ExitToReadyUS/1000,exitToFirstFreshAckMs:First.ExitToReadyUS/1000+first.firstAckFromReadyMs,first,resumed,'],
  ["['staged','ragged','ragged','staged']","['eight','twelve','twelve','eight']"],
]){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,b);
}
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
