import assert from 'node:assert/strict';
import {replay} from '../goal3-funded-independent-v1/run.mjs';

export const rules=['hold','lease64','lease128'];
export const futureWorlds=['persistent','converge','reverse','recur','nearReverse'];
export const secondShift=mode=>mode==='nearReverse'?272:320;
export function children(tape,policy,stop=tape.ticks.length){
 const auth=replay(tape,policy,stop,true);
 const arrivals=new Map(),last={1:-Infinity,'-1':-Infinity},frames=[];
 for(let t=0;t<stop;t++){
  for(const {i,r} of arrivals.get(t)??[]){
   const sign=Math.sign(r.a-r.b);
   if(sign)last[sign]=Math.max(last[sign],i);
  }
  arrivals.delete(t);
  const hold=auth.forecasts[t],mean=(hold[0]+hold[1])/2,pooled=[mean,mean];
  const age=auth.split>=0&&t>=auth.split?t-last[auth.direction]:Infinity;
  frames.push({hold,pooled,lease64:age<64?hold:pooled,lease128:age<128?hold:pooled});
  const r=tape.ticks[t].issue;
  if(r&&Number.isFinite(r.arrives)){
   assert(r.arrives>t);
   const events=arrivals.get(r.arrives)??[];
   events.push({i:t,r});arrivals.set(r.arrives,events);
  }
 }
 return {split:auth.split,direction:auth.direction,cost:auth.cost,frames};
}

function random(seed){
 let x=seed|0||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2**32;};
}
export function law(seed,kind,world,change){
 let low=.34,gain=.25;
 if(kind==='jittered'){
  const u=random(seed);
  const found=(world.endsWith('late')?88:26)+Math.floor(49*u());
  assert.equal(found,change);
  low=.23+.18*u();gain=.20+.14*u();
 }
 return t=>{
  const hi=t>=change?low+gain:low;
  return world.startsWith('down-')?[low,hi]:[hi,low];
 };
}
export function scorer(seed,kind,world,tape,mode){
 assert(futureWorlds.includes(mode));
 const chance=law(seed,kind,world,tape.change),draw=random(seed^0x525a2710);
 return tape.ticks.map(({score},t)=>{
  const p=chance(t);
  if(t<secondShift(mode)||mode==='persistent'||(mode==='recur'&&t>=416))return {p,y:score};
  if(mode==='converge'){
   const min=Math.min(...p);
   return {p:[min,min],y:[Number(draw()<min),Number(draw()<min)]};
  }
  return {p:[p[1],p[0]],y:[score[1],score[0]]};
 });
}
export function gain(q,b,p){
 return ((b[0]-p[0])**2+(b[1]-p[1])**2-(q[0]-p[0])**2-(q[1]-p[1])**2)/2;
}
