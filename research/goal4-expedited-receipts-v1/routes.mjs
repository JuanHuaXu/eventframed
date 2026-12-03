import assert from 'node:assert/strict';
import {routes as original} from '../goal4-cap-transfer-v1/fixtures.mjs';

export function reservationMask(n,seed,all=false){
 let x=(seed^0x71a98b47)>>>0||1;
 const wanted=new Uint8Array(n);
 for(let lo=0;lo+32<n;lo+=32){
  x^=x<<13;x^=x>>>17;x^=x<<5;
  const offset=(x>>>0)&7;
  for(let j=0;j<8;j++)if(lo+4*j+32<n&&(all||j===offset))wanted[lo+4*j]=1;
 }
 return wanted;
}
export function accelerate(late,mask){
 const out=late.map(()=>[]),attempts=mask.reduce((n,x)=>n+x,0);
 let accelerated=0;
 late.forEach((xs,t)=>{
  for(const issue of xs){
   const due=mask[issue]?Math.min(t,issue+4):t;
   assert(due>issue);
   accelerated+=Number(due<t);
   out[due].push(issue);
  }
 });
 for(const xs of out)xs.sort((a,b)=>a-b);
 return {schedule:out,attempts,accelerated};
}
export function routes(data,seed){
 const {selected,late}=original(data,seed);
 const metadata=schedule=>({schedule,attempts:0,accelerated:0});
 return {
  selected:metadata(selected),late:metadata(late),
  reserved:accelerate(late,reservationMask(data.length,seed)),
  all:accelerate(late,reservationMask(data.length,seed,true)),
 };
}
