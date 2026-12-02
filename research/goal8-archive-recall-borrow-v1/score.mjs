import {readFileSync} from 'node:fs';

let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['shared-25','lanes-25','borrow-25'];"],
 ["const sequence=[...arms,...arms.toReversed()];","const sequence=[...arms,...arms.toReversed(),'borrow-50','lanes-50','shared-50'];"],
 ["block:i<4?1:2","block:i<3?1:i<6?2:3"],
 ["x.arm==='idle-exact'","x.arm.startsWith('shared-')"],
 ["assert.equal(First.Rows,104);",`assert.equal(First.Rows,104);
    assert.equal(First.RawRanked,0);
    assert(r.RawRanked>r.RawHydrated&&r.RawHydrated>0);
    const liveOffers=Mode.endsWith('-50')?200:100, historyOffers=400-liveOffers;
    assert.equal(r.HistoryBusy+r.HistoryUS.length+r.HistoryConflicts,historyOffers);
    assert.equal(r.LiveBusy+r.LiveUS.length+r.LiveConflicts,liveOffers);
    assert.equal(r.HistoryBusy+r.LiveBusy,r.RecallBusy);
    assert.equal(r.HistoryQueueUS.length,historyOffers-r.HistoryBusy);
    assert.equal(r.LiveQueueUS.length,liveOffers-r.LiveBusy);
    assert.equal(r.HistoryHandlerUS.length,r.HistoryQueueUS.length);
    assert.equal(r.LiveHandlerUS.length,r.LiveQueueUS.length);
    assert(r.HistoryBorrowed<=r.HistoryHandlerUS.length&&r.LiveBorrowed<=r.LiveHandlerUS.length);
    if(!Mode.startsWith('borrow-'))assert.equal(r.HistoryBorrowed+r.LiveBorrowed,0);`],
 ["captureBusy:r.CaptureBusy,",`historyTimely:timely(r.HistoryUS),liveTimely:timely(r.LiveUS),
      historyBusy:r.HistoryBusy,liveBusy:r.LiveBusy,
      historyQueueP95:q(r.HistoryQueueUS,.95),liveQueueP95:q(r.LiveQueueUS,.95),
      historyHandlerP95:q(r.HistoryHandlerUS,.95),liveHandlerP95:q(r.LiveHandlerUS,.95),
      historyBorrowed:r.HistoryBorrowed,liveBorrowed:r.LiveBorrowed,
      captureBusy:r.CaptureBusy,`],
 ["v.timelyAudits>base.timelyAudits","v.timelyAudits>=base.timelyAudits"],
 ["v.recallTimely>=base.recallTimely","v.historyTimely>=base.historyTimely&&v.liveTimely>=base.liveTimely"],
 ["    console.log(JSON.stringify({...v,ordinaryScreen:build==='ordinary'&&v!==base?screen:null}));",`
    const strict=stats.find(x=>x.block===v.block&&x.arm.startsWith('lanes-'));
    const borrow=v.arm.startsWith('borrow-');
    console.log(JSON.stringify({...v,
      ordinaryScreen:build==='ordinary'&&borrow&&v.block<3?screen:null,
      raceScreen:build==='race'&&borrow&&v.block<3?v.historyTimely>=strict.historyTimely&&v.liveTimely>strict.liveTimely&&v.captureTimely>=strict.captureTimely:null,
      alternateVeto:borrow&&v.block===3?v.historyTimely<base.historyTimely||v.liveTimely<base.liveTimely:null}));`],
]){
  if(source.split(a).length!==2)throw Error('Missing borrow scorer anchor: '+a);
  source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
