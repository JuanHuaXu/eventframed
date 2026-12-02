import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["direct","batch","batch","direct","direct","batch","batch","direct"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[2801,2843,2851,2861].entries()'],
 ['rows.slice(i*3,i*3+3)','rows.slice(i*2,i*2+2)'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,batch=r.Mode==="exactbatch-50"; assert.equal(w.JournalBatch,batch); assert.equal(f.JournalBatch,false); assert.equal(w.JournalSuffix,true);'],
 ['   return {width,captureTimely:',[
  "   const batches={offers:w.BatchOffers,groups:w.BatchGroups,multi:w.BatchMulti,writes:w.BatchWrites,committed:w.BatchCommitted,ok:w.BatchOK,refused:w.BatchRefused,peak:w.BatchPeak};",
  "   if(batch){assert(batches.ok>=w.RecallUS.length&&batches.ok>=batches.committed&&batches.committed>=w.RecallUS.length);",
  "    assert(batches.offers>=batches.ok+batches.refused&&batches.peak>=1&&batches.peak<=4);",
  "    assert(batches.groups>=batches.writes&&batches.groups>=batches.multi&&batches.writes<=batches.committed);}",
  "   else assert(Object.values(batches).every(n=>n===0));",
  "   return {width,batch,batches,captureTimely:",
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(a.batch)-Number(b.batch));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};',
  'return {batch:b.batch,absolute,relative,pass:absolute&&relative};'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
