import {readFileSync} from 'node:fs';

let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['fixed-25','budget-25'];"],
 ["const sequence=[...arms,...arms.toReversed()];","const sequence=[...arms,...arms.toReversed(),'fixed-50','budget-50','budget-50','fixed-50'];"],
 ["block:i<4?1:2","block:Math.floor(i/2)+1"],
 ["x.arm==='idle-exact'","x.arm.startsWith('fixed-')"],
 ["assert.equal(First.Rows,104);",`
    assert.equal(First.Rows,104);
    assert.equal(First.RawRanked,0);
    assert(r.RawRanked>r.RawHydrated);
    const liveOffers=Mode.endsWith('-50')?200:100;
    assert.equal(r.HistoryBusy+r.HistoryUS.length+r.HistoryConflicts,400-liveOffers);
    assert.equal(r.LiveBusy+r.LiveUS.length+r.LiveConflicts,liveOffers);
    assert.equal(r.Profiles.length+r.RecallBusy,400);
    assert.equal(r.Profiles.filter(x=>x.Result==='packet').length,r.RecallUS.length);
    assert.equal(r.Profiles.filter(x=>x.Result==='conflict').length,r.Conflicts);
    const candidate=Mode.startsWith('budget-');
    for(const {Trace:t,HandlerUS:h} of r.Profiles){
      assert(t.pins>=1&&t.pins<=3+Number(candidate)&&t.attempts===t.pins&&!t.backoff);
      assert((t.journalStale??0)===(t.staleAttempt??0)&&(t.staleAttempt??0)<=t.attempts);
      assert((t.staleWork??0)<=h+30);
      assert((t.extraPin??0)===Number(t.pins===4));
      if(t.extraPin||t.budgetDenied)assert(t.staleAttempt>=3&&candidate&&!((t.extraPin??0)&&(t.budgetDenied??0)));
    }
    const live=r.Profiles.filter(x=>x.Live);
    const extra=live.filter(x=>x.Trace.extraPin);
    const extraPackets=extra.filter(x=>x.Result==='packet');
    assert(!r.Profiles.some(x=>!x.Live&&(x.Trace.extraPin||x.Trace.budgetDenied)));`],
 ["captureBusy:r.CaptureBusy,",`historyTimely:timely(r.HistoryUS),liveTimely:timely(r.LiveUS),
      liveBusy:r.LiveBusy,liveConflicts:r.LiveConflicts,liveLate:r.LiveUS.length-timely(r.LiveUS),
      liveHandlerP95:q(live.map(x=>x.HandlerUS),.95),
      liveAttempts:live.reduce((s,x)=>s+x.Trace.attempts,0),extra:extra.length,
      extraPackets:extraPackets.length,extraTimely:extraPackets.filter(x=>x.OfferUS<100000).length,
      budgetDenied:live.filter(x=>x.Trace.budgetDenied).length,
      captureBusy:r.CaptureBusy,`],
 ["v.timelyAudits>base.timelyAudits","v.timelyAudits>=base.timelyAudits"],
 ["v.recallTimely>=base.recallTimely","v.historyTimely>=base.historyTimely&&v.liveTimely>=base.liveTimely"],
 ["?screen:null}));",`?screen:null,
      raceScreen:build==='race'&&v!==base?v.liveTimely>base.liveTimely&&v.historyTimely>=base.historyTimely&&v.captureTimely>=base.captureTimely:null}));`],
]){
  if(source.split(a).length!==2)throw Error('Missing budget scorer anchor: '+a);
  source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
