import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const origin=new URL('../goal4-contrast-selector-v1/selector.mjs',import.meta.url);
const code=readFileSync(origin,'utf8')
 .replaceAll('import.meta.url',JSON.stringify(origin.href))
 .replace("'../goal4-balanced-information-v1/balance.mjs'",JSON.stringify(new URL('../goal4-balanced-information-v1/balance.mjs',import.meta.url).href));
const anchor='source=balanced.toString()';
assert.equal(code.split(anchor).length,2);
const edits=[
 ['let ticks = 0;', 'let ticks = 0;\n  const leaderTrace=trace?new Int8Array(stop).fill(-1):null;'],
 ['forecasts[t] = veto ? p : proposal;','forecasts[t] = veto ? p : proposal;\n    if(leaderTrace)leaderTrace[t]=leader;'],
 ['...(traceProposals ? { traceProposals } : {}),','...(traceProposals ? { traceProposals } : {}), ...(leaderTrace?{leaderTrace}:{}),'],
];
const overlay=edits.map(([a,b])=>`assert.equal(source.split(${JSON.stringify(a)}).length,2);source=source.replace(${JSON.stringify(a)},()=>${JSON.stringify(b)});\n`).join('');
export const {replay}=await import('data:text/javascript;base64,'+Buffer.from(code.replace(anchor,()=>overlay+anchor)).toString('base64'));

const masks=[];
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++)masks.push(1<<i|1<<j|1<<k);
export function truth(seed){
 let x=seed|0||1;x^=x<<13;x^=x>>>17;x^=x<<5;
 const shift=Math.floor((x>>>0)/2**32*6),triple=(14<<shift|14>>>(6-shift))&63;
 return {main:1<<shift,triple,tripleIndex:masks.indexOf(triple)};
}
export function probability(features,mask){
 let bits=features&mask;
 bits^=bits>>>4;bits^=bits>>>2;bits^=bits>>>1;
 return (bits&1)?.84:.16;
}
export function decompose(d,b,p){
 return {energy:d*d,cross:2*d*(b-p)};
}
