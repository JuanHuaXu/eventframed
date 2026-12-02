import {readFileSync} from 'node:fs';

let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['mix25','mix50'];"],
 ["block:i<4?1:2","block:i<2?1:2"],
 ["assert.equal(First.Rows,104);",`
    assert.equal(First.Rows,104);
    assert.equal(r.Profiles.length+r.RecallBusy,400);
    assert.equal(r.Profiles.filter(x=>x.Result==="packet").length,r.RecallUS.length);
    assert.equal(r.Profiles.filter(x=>x.Result==="conflict").length,r.Conflicts);
    const liveOffers=Mode==="mix25"?100:200;
    assert.equal(r.HistoryBusy+r.HistoryUS.length+r.HistoryConflicts,400-liveOffers);
    assert.equal(r.LiveBusy+r.LiveUS.length+r.LiveConflicts,liveOffers);
    for(const x of r.Profiles){
     const t=x.Trace, stale=t.journalStale??0;
     assert(t.pins===t.attempts&&t.pins>=1&&t.pins<=3);
     assert.equal(t.staleAttempt??0,stale);
     assert.equal(x.Windows?.length??0,stale);
     if(stale)assert(x.Live);
     for(const w of x.Windows??[]){
      assert(["before-submit","before-lock-request","awaiting-lock"].includes(w.Band));
      assert(w.PinToWriteUS>=0&&w.PinToSubmitUS>=0&&w.LockWaitUS>=0&&w.WriteLeadToLockUS>=0);
      if(w.Band==="before-submit")assert(w.PinToWriteUS<=w.PinToSubmitUS);
      if(w.Band==="awaiting-lock")assert(w.WriteLeadToLockUS<=w.LockWaitUS);
     }
    }
    const live=r.Profiles.filter(x=>x.Live);
    const summarize=samples=>{
     const w=samples.flatMap(x=>x.Windows??[]);
     const bands=["before-submit","before-lock-request","awaiting-lock"];
     const count=Object.fromEntries(bands.map(k=>[k,w.filter(x=>x.Band===k).length]));
     const quant=(xs,k,p)=>q(xs.map(x=>x[k]),p);
     return {n:samples.length,stale:w.length,bands:count,
      pinToWriteP50:quant(w,"PinToWriteUS",.5),pinToSubmitP50:quant(w,"PinToSubmitUS",.5),
      lockWaitP50:quant(w,"LockWaitUS",.5),lockWaitP95:quant(w,"LockWaitUS",.95),
      pinToWriteP95:quant(w,"PinToWriteUS",.95)};
    };`],
 ["ackMs:AckUS/1000,","ackMs:AckUS/1000,readyMs:ReadyUS/1000,"],
 ["captureBusy:r.CaptureBusy,",`historyTimely:timely(r.HistoryUS),liveTimely:timely(r.LiveUS),
      liveConflicts:r.LiveConflicts,liveBusy:r.LiveBusy,liveLate:r.LiveUS.length-timely(r.LiveUS),
      windows:summarize(live),terminal:summarize(live.filter(x=>x.Result==="conflict")),
      terminalLast:summarize(live.filter(x=>x.Result==="conflict").map(x=>({...x,Windows:x.Windows.slice(-1)}))),
      retriedPackets:summarize(live.filter(x=>x.Result==="packet"&&x.Trace.attempts>1)),
      captureBusy:r.CaptureBusy,`],
]){
 if(source.split(a).length!==2)throw Error('Missing conflict scorer anchor: '+a);
 source=source.replace(a,()=>b);
}
const report='  for(const v of stats){';
if(source.split(report).length!==2)throw Error('Missing final scorer report');
source=source.slice(0,source.indexOf(report))+'  for(const v of stats)console.log(JSON.stringify(v));\n}\n';
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
