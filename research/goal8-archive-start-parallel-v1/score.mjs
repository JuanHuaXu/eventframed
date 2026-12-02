import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['serial','parallel'];"],
 ["block:i<4?1:2","block:i<2?1:2"],
 ["x.arm==='idle-exact'","x.arm==='serial'"],
 ["assert.equal(First.Rows,104);",`assert.equal(First.Rows,104);
    const s=r.Startup;
    assert.equal(r.Rows,104+r.CaptureUS.length);
    assert(s.archivedVerify>0&&s.startupRecycle>0&&s.metaOpen>0&&s.serviceInit>0);
    const nested=s.manifest+s.archivedVerify+s.mutableVerify+s.availability+s.startupRecycle;
    const outer=s.owner+s.archive+s.metaOpen+s.serviceInit;
    assert(nested<=s.archive&&outer<=ReadyUS);
    assert.equal(r.HistoryBusy+r.HistoryUS.length+r.HistoryConflicts,300);
    assert.equal(r.LiveBusy+r.LiveUS.length+r.LiveConflicts,100);
    assert(r.Profiles.every(v=>v.Trace.attempts===v.Trace.pins&&v.Trace.pins<=3));`],
 ["ackMs:AckUS/1000,",`ackMs:AckUS/1000,readyMs:ReadyUS/1000,
      readyRemainingMs:(ReadyUS-outer)/1000,
      ms:Object.fromEntries(Object.entries(s).map(([k,v])=>[k,v/1000])),
      historyTimely:timely(r.HistoryUS),liveTimely:timely(r.LiveUS),`],
 ["v.timelyAudits>base.timelyAudits","v.timelyAudits>=0.95*base.timelyAudits"],
 ["v.recallTimely>=base.recallTimely","v.historyTimely>=base.historyTimely&&v.liveTimely>=base.liveTimely"],
 ["v.ackMs<=1.1*base.ackMs","v.ackMs<base.ackMs"],
 ["ordinaryScreen:build==='ordinary'&&v!==base?screen:null","pairScreen:v!==base?screen:null"],
]){
 if(source.split(a).length!==2)throw Error('Missing startup scorer anchor: '+a);
 source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
