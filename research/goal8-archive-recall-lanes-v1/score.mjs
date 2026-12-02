import {readFileSync} from 'node:fs';

let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['shared','lanes'];"],
 ["block:i<4?1:2","block:i<2?1:2"],
 ["x.arm==='idle-exact'","x.arm==='shared'"],
 ["assert.equal(First.Rows,104);",`assert.equal(First.Rows,104);
    assert.equal(First.RawRanked,0);
    assert(r.RawRanked>r.RawHydrated&&r.RawHydrated>0);
    assert.equal(r.HistoryBusy+r.HistoryUS.length+r.HistoryConflicts,300);
    assert.equal(r.LiveBusy+r.LiveUS.length+r.LiveConflicts,100);
    assert.equal(r.HistoryBusy+r.LiveBusy,r.RecallBusy);
    assert.equal(r.HistoryQueueUS.length,300-r.HistoryBusy);
    assert.equal(r.LiveQueueUS.length,100-r.LiveBusy);`],
 ["captureBusy:r.CaptureBusy,",`historyTimely:timely(r.HistoryUS),liveTimely:timely(r.LiveUS),
      historyBusy:r.HistoryBusy,liveBusy:r.LiveBusy,
      historyQueueP95:q(r.HistoryQueueUS,.95),liveQueueP95:q(r.LiveQueueUS,.95),
      captureBusy:r.CaptureBusy,`],
 ["v.timelyAudits>base.timelyAudits","v.timelyAudits>=base.timelyAudits"],
 ["v.recallTimely>=base.recallTimely","v.historyTimely>=base.historyTimely&&v.liveTimely>=base.liveTimely"],
 ["?screen:null}));",`?screen:null,
      raceScreen:build==='race'&&v!==base?v.historyTimely>base.historyTimely&&v.liveTimely>=base.liveTimely&&v.captureTimely>=base.captureTimely:null}));`],
]){
  if(source.split(a).length!==2)throw Error('Missing lanes scorer anchor: '+a);
  source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
