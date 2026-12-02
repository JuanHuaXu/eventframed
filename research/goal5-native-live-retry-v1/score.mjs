import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-width-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['const order=[3,4,6,4,6,3,6,3,4], pairs=[];',
  'const order=["base","retry","retry","base","base","retry","retry","base"], pairs=[];'],
 ["order.map(n=>'exact'+n+'-50')","order.map(mode=>'exact'+mode+'-50')"],
 ['[2683,2699,2711].entries()','[3001,3011,3019,3037].entries()'],
 ['rows.slice(i*3,i*3+3)','rows.slice(i*2,i*2+2)'],
 [String.raw`width=Number(r.Mode.match(/^exact(\d+)-50$/)[1]);`,
  'width=4,retry=r.Mode==="exactretry-50"; assert.equal(w.BonusRetry,retry); assert.equal(f.BonusRetry,false);'],
 ['   return {width,captureTimely:',[
  '   assert.equal(w.Startup.sealedWorkers,6);assert.equal(w.Startup.sealedScanRows,96);assert.equal(w.JournalBatch,true);',
  '   const stats={extraRequests:0,extraStarts:0,extraTimely:0,extraLate:0,extraTerminal:0,refusedBudget:0,refusedWitness:0};',
  '   for(const p of w.Profiles){',
  '    const t=p.Trace,x=t.bonusStarted??0,ok=t.bonusSucceeded??0;',
  '    assert(x>=0&&x<=2&&x<=(t.bonusAllowed??0));',
  '    assert(t.pins<=3+x&&ok<=1);',
  '    if(x){assert(retry&&t.pins===3+x);stats.extraRequests++;stats.extraStarts+=x;',
  '     if(ok){assert.equal(p.Result,"packet");stats[p.OfferUS<=100000?"extraTimely":"extraLate"]++;}',
  '     else{assert.equal(p.Result,"conflict");stats.extraTerminal++;}',
  '    }else assert.equal(ok,0);',
  '    stats.refusedBudget+=t.bonusNoBudget??0;stats.refusedWitness+=t.bonusNoWitness??0;',
  '   }',
  '   if(!retry)assert(Object.values(stats).every(n=>n===0));',
  '   return {width,retry,stats,captureTimely:',
 ].join('\n')],
 ['}).sort((a,b)=>a.width-b.width);','}).sort((a,b)=>Number(a.retry)-Number(b.retry));'],
 ['return {width:b.width,absolute,relative,pass:absolute&&relative};','return {retry:b.retry,absolute,relative,pass:absolute&&relative};'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
