import assert from 'node:assert/strict';
import {firstCrossing} from '../goal3-split-renewal-v1/renewal.mjs';

export const prices={fifo:null,manifest:0,lookup1:1,lookup2:2};
const budget=96,verifyPrice=4;
function rng(seed){
 let x=seed|0||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2**32;};
}
export function offers(seed,frequency,coverage,delta){
 const draw=rng(seed),roots=[],schedule=[],hidden=[];
 for(let t=0;t<96;t++){
  let id;
  if(draw()<frequency||!roots.length){
   id=roots.length;
   const shared=draw()<.85,u=draw(),v=draw();
   roots.push([Number(u<.34+delta),Number((shared?u:v)<.34)]);
  }else id=Math.floor(draw()*roots.length);
  schedule.push({issue:t,manifest:draw()<coverage?id:null});
  const [a,b]=roots[id];
  hidden.push({id,a:a^Number(draw()<.025),b:b^Number(draw()<.025)});
 }
 return {schedule,read:t=>hidden[t]};
}
export function acquire(stream,policy){
 assert(Object.hasOwn(prices,policy));
 const price=prices[policy],seen=new Set(),observed=[];
 let spend=0,purchases=0,lookups=0;
 for(const o of stream.schedule){
  if(spend+verifyPrice+(price??0)>budget)break;
  if(price!==null){
   lookups++;spend+=price;
   if(o.manifest===null||seen.has(o.manifest))continue;
  }
  spend+=verifyPrice;
  purchases++;
  const r=stream.read(o.issue);
  if(price!==null)assert.equal(r.id,o.manifest,'unverified lineage');
  if(seen.has(r.id))continue;
  seen.add(r.id);
  observed.push({issue:o.issue,release:o.issue+2+Number(price>0),a:r.a,b:r.b});
 }
 return {spend,purchases,lookups,roots:observed.length,crossing:firstCrossing(observed,1)};
}
