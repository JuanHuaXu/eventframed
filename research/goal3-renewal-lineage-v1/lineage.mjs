import assert from 'node:assert/strict';
import {firstCrossing,fixedSign} from '../goal3-split-renewal-v1/renewal.mjs';
function rng(seed){
 let x=seed|0||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2**32;};
}
export function drawLineages(seed,size,noise,delta){
 assert([1,2,4,8].includes(size));
 const draw=rng(seed),receipts=[];
 for(let root=0;root<24/size;root++){
  const shared=draw()<.85,u=draw(),v=draw();
  const a=Number(u<.34+delta),b=Number((shared?u:v)<.34);
  let f,g;
  for(let slot=0;slot<size;slot++){
   if(slot===0||noise==='fresh-flips'){f=Number(draw()<.025);g=Number(draw()<.025);}
   const issue=(root*size+slot)*3;
   receipts.push({root,slot,issue,release:issue+2,a:a^f,b:b^g});
  }
 }
 return receipts;
}
export function rootReceipts(rows,size,cut=Infinity){
 assert([1,2,4,8].includes(size));
 const first=[],means=[];
 const byKey=new Map();
 for(const row of rows){
  assert(Number.isInteger(row.root)&&row.root>=0&&row.root<24/size);
  assert(Number.isInteger(row.slot)&&row.slot>=0&&row.slot<size);
  assert(row.release>row.issue);
  const k=row.root*size+row.slot;
  assert(!byKey.has(k),'duplicate declared slot');
  byKey.set(k,row);
 }
 for(let root=0;root<24/size;root++){
  const r=byKey.get(root*size);
  if(!r||r.release>cut)break;
  first.push(r);
 }
 for(let root=0;root<24/size;root++){
  const rows=Array.from({length:size},(_,i)=>byKey.get(root*size+i));
  if(rows.some(r=>!r||r.release>cut))break;
  means.push({issue:Math.max(...rows.map(r=>r.issue)),release:Math.max(...rows.map(r=>r.release)),
   a:rows.reduce((s,r)=>s+r.a,0)/size,b:rows.reduce((s,r)=>s+r.b,0)/size});
 }
 assert(first.every((r,i)=>i===0||first[i-1].release<r.release));
 assert(means.every((r,i)=>i===0||means[i-1].release<r.release));
 return {first,means};
}
export function qualify(rows,size){
 const {first,means}=rootReceipts(rows,size);
 return {
  rawAny:firstCrossing(rows,1),rawSign:fixedSign(rows,1),
  firstAny:firstCrossing(first,1),firstSign:fixedSign(first,1),rootMean:firstCrossing(means,1),
 };
}
