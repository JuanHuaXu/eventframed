import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["base","early","early","base","base","early"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[3041,3061,3079].entries()'],
 ['rows.slice(i*3,i*3+3)','rows.slice(i*2,i*2+2)'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,early=r.Mode==="exactearly-50"; assert.equal(w.EarlyStale,early); assert.equal(f.EarlyStale,false);'],
 ['   return {width,captureTimely:',[
  '   assert.equal(w.Startup.sealedWorkers,6); assert.equal(w.Startup.sealedScanRows,96);',
  '   assert.equal(w.JournalBatch,true); assert.equal(w.BonusRetry,true);',
  '   const stats={early:0,locked:0,bonusStarts:0,earlyRequests:0,earlyTimely:0,earlyTerminal:0};',
  '   for(const p of w.Profiles){const t=p.Trace,n=t.journalEarlyReject??0;',
  '    assert.equal((p.Windows??[]).filter(w=>w.Band==="early-before-queue").length,n);',
  '    stats.early+=n;stats.locked+=t.journalStale??0;stats.bonusStarts+=t.bonusStarted??0;',
  '    if(n){assert(early&&p.Live);stats.earlyRequests++;if(p.Result==="packet"&&p.OfferUS<=100000)stats.earlyTimely++;if(p.Result==="conflict")stats.earlyTerminal++;}',
  '   }',
  '   return {width,early,stats,captureTimely:',
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(a.early)-Number(b.early));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};','return {early:b.early,absolute,relative,pass:absolute&&relative};'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
