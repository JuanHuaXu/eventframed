import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2], data={};
for(const build of ['ordinary','race']){
 let raw;
 try{raw=readFileSync(join(dir,build+'.txt'),'utf8');}
 catch(err){if(err.code!=='ENOENT')throw err;raw=gunzipSync(readFileSync(join(dir,build+'.txt.gz'))).toString();}
 const cuts=Array.from(raw.matchAll(/READY_CUT_CHECK (staged|committed|acknowledged) (\d+) (\d+) (\d+)/g),m=>[m[1],...m.slice(2).map(Number)]);
 assert.deepEqual(cuts,['staged','committed','acknowledged'].flatMap(stage=>Array.from({length:4},(_,i)=>[stage,i,stage==='staged'?0:3,3])));
 data[build]=cuts;
}
let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["direct","batch","batch","direct"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[2879,2897].entries()'],
 ['rows.slice(i*3,i*3+3)','rows.slice(i*2,i*2+2)'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,batch=r.Mode==="exactbatch-50"; assert.equal(w.JournalBatch,batch); assert.equal(f.JournalBatch,false);'],
 ['   return {width,captureTimely:',[
  '   assert(r.EnterUS>0&&r.ReadyUS>=r.EnterUS&&w.ChildOpenUS>0&&w.FirstCaptureAttempts>0);',
  '   assert(w.FirstCaptureUS+2>=w.FirstHandlerUS+w.FirstDispatchUS);',
  '   if(batch)assert(w.BatchCommitted>=w.RecallUS.length&&w.BatchPeak<=4&&w.BatchPeak>0);',
  '   const first={enter:r.EnterUS,open:w.ChildOpenUS,archive:w.Startup.archive,archiveVerify:w.Startup.archivedVerify,readyToAck:r.AckUS-r.ReadyUS,dispatch:w.FirstDispatchUS,handler:w.FirstHandlerUS,offer:w.FirstCaptureUS,attempts:w.FirstCaptureAttempts};',
  '   return {width,batch,first,captureTimely:',
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(a.batch)-Number(b.batch));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};','return {batch:b.batch,absolute,relative,pass:absolute&&relative};'],
 ['console.log(JSON.stringify({pairs},null,2));','console.log(JSON.stringify({cuts:'+JSON.stringify(data)+',pairs},null,2));'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
