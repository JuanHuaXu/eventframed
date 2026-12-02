import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["base","preload","early","preload","early","base","early","base","preload"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[3109,3121,3137].entries()'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,mode=r.Mode.match(/^exact(base|preload|early)-50$/)[1]; assert.equal(w.EarlyStale,mode==="early"); assert.equal(f.EarlyStale,false);'],
 ['   return {width,captureTimely:',[
  '   assert.equal(w.Startup.sealedWorkers,6); assert.equal(w.Startup.sealedScanRows,96);',
  '   assert.equal(w.JournalBatch,true); assert.equal(w.BonusRetry,true);',
  '   const preload={us:w.Startup.earlyPreload??0,ids:w.Startup.earlyPreloadIDs??0};',
  '   assert.equal(f.Startup.earlyPreloadIDs??0,0);',
  '   if(mode==="base")assert.deepEqual(preload,{us:0,ids:0});',
  '   else assert(preload.us>0&&preload.ids>0&&preload.ids<=2048&&preload.us<w.ChildOpenUS);',
  '   let early=0,locked=0;',
  '   for(const p of w.Profiles){const n=p.Trace.journalEarlyReject??0;',
  '    assert.equal((p.Windows??[]).filter(w=>w.Band==="early-before-queue").length,n);',
  '    early+=n;locked+=p.Trace.journalStale??0;if(n)assert(mode==="early"&&p.Live);',
  '   }',
  '   return {width,mode,preload,early,locked,openUS:w.ChildOpenUS,captureTimely:',
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>["base","preload","early"].indexOf(a.mode)-["base","preload","early"].indexOf(b.mode));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};','return {mode:b.mode,absolute,relative,pass:absolute&&relative};'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
