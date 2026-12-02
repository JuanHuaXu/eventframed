import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];','const order=[4,2,6,2,6,4,6,4,2], pairs=[];'],
 ['[2683,2699,2711].entries()','[2953,2957,2963].entries()'],
 ['assert.equal(w.RecallWidth,width);','assert.equal(w.RecallWidth,4);'],
 ['   return {width,captureTimely:',[
  '   assert.equal(w.JournalBatch,true); assert.equal(w.JournalSuffix,true); assert.equal(w.Startup.sealedScanRows,96);',
  '   assert.equal(w.Startup.sealedWorkers,width); assert.equal(w.Startup.sealedFileCount,6);',
  '   const files=Array.from({length:6},(_,i)=>Object.fromEntries(["Begin","Open","Proof","End"].map(k=>[k,w.Startup["sealedFile"+i+k]])));',
  '   for(const row of files){assert(row.Begin>=0&&row.Open>0&&row.Proof>0&&row.End<=w.Startup.archivedVerify);',
  '    assert(Math.abs(row.End-row.Begin-row.Open-row.Proof)<=2);}',
  '   const last=files.reduce((a,b)=>a.End>b.End?a:b);',
  '   const startup={files,last,openSum:files.reduce((n,f)=>n+f.Open,0),proofSum:files.reduce((n,f)=>n+f.Proof,0),phase:w.Startup.archivedVerify,enter:r.EnterUS,child:w.ChildOpenUS};',
  '   return {width,startup,captureTimely:',
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(b.width===4)-Number(a.width===4)||a.width-b.width);'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
