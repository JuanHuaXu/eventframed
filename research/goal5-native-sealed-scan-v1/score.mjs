import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["legacy","scan","scan","legacy","legacy","scan"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[2903,2917,2927].entries()'],
 ['rows.slice(i*3,i*3+3)','rows.slice(i*2,i*2+2)'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,scan=r.Mode==="exactscan-50"; assert.equal(w.JournalBatch,true); assert.equal(w.JournalSuffix,true); assert.equal(f.JournalBatch,false);'],
 ['   return {width,captureTimely:',[
  '   assert(r.EnterUS>0&&r.ReadyUS>=r.EnterUS&&w.ChildOpenUS>0&&w.Startup.archivedVerify>0);',
  '   assert.equal(w.Startup.sealedScanRows??0,scan?96:0);',
  '   const startup={scanRows:w.Startup.sealedScanRows??0,enter:r.EnterUS,open:w.ChildOpenUS,archive:w.Startup.archive,verify:w.Startup.archivedVerify,readyToAck:r.AckUS-r.ReadyUS};',
  '   return {width,scan,startup,captureTimely:',
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(a.scan)-Number(b.scan));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};','return {scan:b.scan,absolute,relative,pass:absolute&&relative};'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
