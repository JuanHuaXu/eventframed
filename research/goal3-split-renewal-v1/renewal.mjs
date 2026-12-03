import assert from 'node:assert/strict';
import {gain} from '../goal3-split-expiry-v1/expiry.mjs';

const stakes=[.5,.75,1],starts=[320,416],alpha=.01;
export const choices=['expire','always','verified','fixedSign'];
function rng(seed){
 let x=seed|0||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2**32;};
}
export function firstCrossing(receipts,direction,maxTick=Infinity){
 const w=[1,1,1];
 for(const r of receipts){
  if(r.release>maxTick)break;
  assert(r.release>r.issue);
  for(let j=0;j<stakes.length;j++)w[j]*=1+stakes[j]*direction*(r.a-r.b);
  if((w[0]+w[1]+w[2])/3>=1/alpha)return {origin:r.issue,release:r.release};
 }
 return null;
}
export function fixedSign(receipts,direction){
 let wins=0,n=0;
 for(const r of receipts){
  const sign=direction*(r.a-r.b);
  if(sign){n++;wins+=Number(sign>0);}
 }
 let term=2**(-n),tail=0;
 for(let k=0;k<=n;k++){
  if(k>=wins)tail+=term;
  term*= (n-k)/(k+1);
 }
 const last=receipts.at(-1);
 return tail<=alpha&&last?{origin:last.issue,release:last.release}:null;
}
export function schedule(seed,scored,auth,count){
 assert([12,24].includes(count));
 const out=[];
 for(const [block,start] of starts.entries()){
  if(auth.split<0||auth.split>start)continue;
  const draw=rng(seed^Math.imul(block+1,0xa03729f5)),receipts=[];
  for(let i=0;i<count;i++){
   const issue=start+3*i,[p,q]=scored[issue].p;
   const shared=draw()<.85,u=draw(),v=draw(),ea=draw()<.025,eb=draw()<.025;
   receipts.push({issue,release:issue+2,a:Number(u<p)^Number(ea),b:Number((shared?u:v)<q)^Number(eb)});
  }
  const [a,b]=scored[start].p,positive=auth.direction*(a-b)>0;
  assert(receipts.every(r=>{
   const [u,v]=scored[r.issue].p;
   return u===a&&v===b;
  }));
  const last=receipts.at(-1);
  out.push({positive,receipts,always:{origin:last.issue,release:last.release},
   verified:firstCrossing(receipts,auth.direction),fixedSign:fixedSign(receipts,auth.direction)});
 }
 return out;
}
export function evaluate(scored,auth,blocks){
 const scores=Object.fromEntries(choices.map(r=>[r,0]));
 for(let t=320;t<512;t++){
  const f=auth.frames[t];
  for(const rule of choices){
   const grant=rule!=='expire'&&blocks.some(b=>b[rule]&&t>=b[rule].release&&t<b[rule].origin+64);
   scores[rule]+=gain(grant?f.hold:f.lease64,f.pooled,scored[t].p)/192;
  }
 }
 return scores;
}
