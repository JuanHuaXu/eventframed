import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const origin=new URL('../goal4-incumbent-shrink-v1/shrink.mjs',import.meta.url);
const raw=readFileSync(origin,'utf8');
const originArg=/,import\.meta\.url\)/g;
assert.equal([...raw.matchAll(originArg)].length,2);
const code=raw.replace(originArg,()=>","+JSON.stringify(origin.href)+")");
const top=[
 ['"fixedCap", "ageShrink"].includes(arm)','"fixedCap", "ageShrink", "twoTriple", "tripleQuad"].includes(arm)'],
 ['"fixedCap","ageShrink"].includes(arm)','"fixedCap","ageShrink","twoTriple","tripleQuad"].includes(arm)'],
 ['else if(arm==="fixedCap")','else if(arm==="fixedCap"||arm==="twoTriple"||arm==="tripleQuad")'],
];
const anchor='const edits=[';
const overlay=[
 ['const width = masks.length;', 'for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++)for(let l=k+1;l<6;l++) masks.push((1<<i)|(1<<j)|(1<<k)|(1<<l));\nconst width=masks.length;'],
 ['let best=-Infinity;', 'let best=-Infinity,second=-1,secondScore=-Infinity;'],
 ['if(score>best){best=score;leader=j;}','if(arm==="tripleQuad"&&j>=20){if(score>secondScore){secondScore=score;second=j;}}\n        else if(score>best){if(arm==="twoTriple"){second=leader;secondScore=best;} best=score;leader=j;}\n        else if(arm==="twoTriple"&&score>secondScore){secondScore=score;second=j;}'],
 ['if(leader>=0){active[activeCount++]=leader;odds[leader]=Math.exp(2*gains[leader]);}', 'if(leader<0&&second>=0){leader=second;second=-1;}\n      if(leader>=0){active[activeCount++]=leader;if(second>=0)active[activeCount++]=second;\n        for(let i=0;i<activeCount;i++){const chosen=active[i];odds[chosen]=Math.exp(2*gains[chosen])/activeCount;}}'],
 ];
function compile(expanded){
 let s=code;
 for(const [old,next] of top){
  assert.equal(s.split(old).length,2,old);
  s=s.replace(old,()=>next);
 }
 const edits=overlay.slice(expanded?0:1).map(pair=>JSON.stringify(pair)+',\n').join('');
 assert.equal(s.split(anchor).length,2);
 return import('data:text/javascript;base64,'+Buffer.from(s.replace(anchor,()=>anchor+'\n'+edits)).toString('base64'));
}
const [narrow,wide]=await Promise.all([compile(false),compile(true)]);
export const replay=(data,receipts,arm,...rest)=>(arm==='tripleQuad'?wide:narrow).replay(data,receipts,arm,...rest);
