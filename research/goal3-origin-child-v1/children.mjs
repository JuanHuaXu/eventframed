import assert from 'node:assert/strict';
import {replay} from '../goal3-funded-independent-v1/run.mjs';

const decay=2**(-1/48);
const weight=Float64Array.from({length:256},(_,t)=>decay**t);
export const armNames=['ordered','arrival','origin','originSigned'];

export function childForecasts(tape,policy,stop=tape.ticks.length){
 assert(stop<=weight.length);
 const authorised=replay(tape,policy,stop,true);
 const arrivals=new Map(),out=Object.fromEntries(armNames.map(a=>[a,[]]));
 let massArrival=0,diffArrival=0,massOrigin=0,diffOrigin=0;
 for(let t=0;t<stop;t++){
  massArrival*=decay;diffArrival*=decay;
  massOrigin*=decay;diffOrigin*=decay;
  for(const {issue,r} of arrivals.get(t)??[]){
   const age=t-issue,w=weight[age],d=r.a-r.b;
   massArrival++;diffArrival+=d;massOrigin+=w;diffOrigin+=w*d;
  }
  arrivals.delete(t);
  const pair=authorised.forecasts[t];
  out.ordered.push(pair);
  const centre=(pair[0]+pair[1])/2,room=Math.min(centre,1-centre);
  const split=authorised.split>=0&&t>=authorised.split;
  for(const [arm,raw] of [['arrival',diffArrival/(2*(8+massArrival))],['origin',diffOrigin/(2*(8+massOrigin))],['originSigned',diffOrigin/(2*(8+massOrigin))]]){
   const d=Math.max(-room,Math.min(room,raw));
   const permitted=split&&(arm!=='originSigned'||Math.sign(d)===authorised.direction);
   out[arm].push(!split?pair:permitted?[centre+d,centre-d]:[centre,centre]);
  }
  const r=tape.ticks[t].issue;
  if(r&&Number.isFinite(r.arrives)){
   assert(r.arrives>t);
   const batch=arrivals.get(r.arrives)??[];
   batch.push({issue:t,r});arrivals.set(r.arrives,batch);
  }
 }
 return {out,split:authorised.split,direction:authorised.direction,cost:authorised.cost,settled:authorised.settled};
}
