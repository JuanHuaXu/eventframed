import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {independentTape} from '../goal3-funded-independent-v1/run.mjs';

const encode=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const extend=(s,a,b)=>{
 assert.equal(s.split(a).length,2,a);
 return s.replace(a,()=>b);
};
const legacy=extend(readFileSync(new URL('../goal3-metadata-pairing-v1/sim.mjs',import.meta.url),'utf8'),
 'const horizon = 256;','const horizon = 512;');
let J=readFileSync(new URL('../goal3-delayed-brier-blend-v1/tape.mjs',import.meta.url),'utf8');
J=extend(J,"'../goal3-metadata-pairing-v1/sim.mjs'",JSON.stringify(encode(legacy)));
J=extend(J,'length:256','length:512');
const {makeTape}=await import(encode(J));

export const routes=['normal','reserved','fast4','fast1'];
export function timingTape(seed,kind,world,release,route){
 assert(routes.includes(route));
 const original=independentTape(seed,kind,world,release);
 const variant=world.includes('-')?world.split('-')[1]:world;
 const extended=makeTape(seed,variant,0,kind);
 assert.equal(original.change,extended.change);
 assert.equal(original.ticks.length,256);
 assert.equal(extended.ticks.length,512);
 let issued=0,attempts=0,expedited=0;
 const seededSlot=(seed>>>11)&3;
 const ticks=extended.ticks.map(({score},i)=>{
  const out={score:world.startsWith('down-')?[score[1],score[0]]:score};
  assert(i>=256||(out.score[0]===original.ticks[i].score[0]&&out.score[1]===original.ticks[i].score[1]));
  const r=original.ticks[i]?.issue;
  if(r){
   const selected=route==='fast4'||route==='fast1'||route==='reserved'&&issued%4===seededSlot;
   const cap=route==='fast1'?1:4;
   const arrives=selected&&Number.isFinite(r.arrives)?Math.min(r.arrives,i+cap):r.arrives;
   issued++;
   attempts+=Number(selected);
   expedited+=Number(arrives<r.arrives);
   out.issue={...r,arrives};
  }
  return out;
 });
 assert.equal(issued,64);
 return {ticks,change:original.change,attempts,expedited};
}
