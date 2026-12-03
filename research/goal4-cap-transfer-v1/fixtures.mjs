import {input} from '../goal4-triple-scout-v1/run.mjs';
import {schedules} from '../goal4-parity-audit-factorial-v1/run.mjs';
import {truth,probability} from '../goal4-reversal-attribution-v1/diagnostic.mjs';

function rng(seed){
 let x=seed>>>0||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2**32;};
}
export function fixture(seed,kind,world,family){
 const base=input(seed,kind,world);
 if(family==='abrupt')return base;
 const {main,triple}=truth(seed),gate=main===1?32:main>>>1;
 const draw=rng(seed^0x983da44d),{change}=base;
 return {change,data:base.data.map(({features},t)=>{
  let mix=0;
  if(world==='main-triple'||world==='triple-main'){
   const f=family==='gradual'?Math.max(0,Math.min(1,(t-change)/48)):Number(t>=change);
   mix=world==='main-triple'?f:1-f;
   if(family==='gated'&&!(features&gate))mix=0;
  }
  const pMain=probability(features,main)>.5?.78:.22;
  const pTriple=probability(features,triple)>.5?.78:.22;
  const p=world==='noise'?.5:(1-mix)*pMain+mix*pTriple;
  return {features,y:Number(draw()<p)};
 })};
}
export function routes(data,seed){
 const draw=rng(seed^0xa281f271), n=data.length;
 const ordinary=schedules(data,seed,false).routes[0].map(xs=>xs.filter(i=>i+32<n));
 const selected=schedules(data,seed,true).routes[0].map(xs=>xs.filter(i=>i+32<n));
 const late=Array.from({length:n},()=>[]);
 for(const issue of selected.flat().sort((a,b)=>a-b))late[issue+24+Math.floor(9*draw())].push(issue);
 return {ordinary,selected,late};
}
