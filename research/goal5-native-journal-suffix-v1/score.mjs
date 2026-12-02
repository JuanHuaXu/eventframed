import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["full","suffix","suffix","full","full","suffix","suffix","full"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[2741,2753,2777,2791].entries()'],
 ['rows.slice(i*3,i*3+3)','rows.slice(i*2,i*2+2)'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,suffix=r.Mode==="exactsuffix-50"; assert.equal(w.JournalSuffix,suffix); assert.equal(f.JournalSuffix,false);'],
 ['   return {width,captureTimely:',
  '   const calls=numbers(w.Profiles,"journalMotionCalls").reduce((a,b)=>a+b,0), scans=numbers(w.Profiles,"journalMotionRows").reduce((a,b)=>a+b,0);\n   assert(calls>=w.RecallUS.length&&calls>0&&scans>=0);\n   if(!suffix)assert(scans>=104*calls);\n   return {width,suffix,calls,scans,motion:summarize(numbers(w.Profiles,"journalMotion")),captureTimely:'],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(a.suffix)-Number(b.suffix));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};',
  'return {suffix:b.suffix,absolute,relative,pass:absolute&&relative};'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
