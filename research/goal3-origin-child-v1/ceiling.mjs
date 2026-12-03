import {readFileSync} from 'node:fs';
import {independentTape,replay} from '../goal3-funded-independent-v1/run.mjs';

// Hindsight constant half-difference, fitted only for diagnostic scoring.
export function constantCeiling(target,room,total){
 if(!target.length)return 0;
 const mean=target.reduce((a,b)=>a+b,0)/target.length;
 const d=Math.max(-room,Math.min(room,mean));
 return target.reduce((s,v)=>s+2*d*v-d*d,0)/total;
}
if(import.meta.main){
 const {cells}=JSON.parse(readFileSync(process.argv[2]));
 const out=cells.map(({kind,release,world,rows})=>{
  const result={};
  for(const policy of ['incumbent','fundedPrefix']){
   let ceiling=0,coverage=0;
   for(const row of rows){
    if(row[policy].split<0)continue;
    const tape=independentTape(row.seed,kind,world,release);
    const r=replay(tape,policy,256,true),start=Math.max(r.split,tape.change);
    const target=[],total=256-tape.change;
    let room=.5;
    for(let t=start;t<256;t++){
     const [a,b]=r.forecasts[t],m=(a+b)/2,[y1,y2]=tape.ticks[t].score;
     room=Math.min(room,m,1-m);
     target.push((y1-y2)/2);
    }
    ceiling+=constantCeiling(target,room,total);
    coverage+=target.length/total;
   }
   result[policy]={ceiling:ceiling/rows.length,coverage:coverage/rows.length};
  }
  return {kind,release,world,result};
 });
 console.log(JSON.stringify(out,null,2));
}
