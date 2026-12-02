import {readFileSync} from 'node:fs';

let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['nested','repin'];"],
 ["block:i<4?1:2","block:i<2?1:2"],
 ["x.arm==='idle-exact'","x.arm==='nested'"],
 ["assert.equal(First.Rows,104);",`
    assert.equal(First.Rows,104);
    assert.equal(First.RawRanked,0);
    assert(r.RawRanked>r.RawHydrated);
    assert.equal(r.HistoryBusy+r.HistoryUS.length+r.HistoryConflicts,300);
    assert.equal(r.LiveBusy+r.LiveUS.length+r.LiveConflicts,100);
    assert.equal(r.Profiles.length+r.RecallBusy,400);
    assert.equal(r.Profiles.filter(x=>x.Result==='packet').length,r.RecallUS.length);
    assert.equal(r.Profiles.filter(x=>x.Result==='conflict').length,r.Conflicts);
    for(const {Trace:t,HandlerUS:h} of r.Profiles){
      assert(t.pins>=1&&t.pins<=3&&t.attempts>=t.pins&&t.attempts<=5*t.pins);
      assert((t.journalStale??0)<=(t.staleAttempt??0)&&(t.staleAttempt??0)<=t.attempts);
      assert((t.staleWork??0)+(t.backoff??0)<=h+30);
      assert((t.nativeShard??0)+(t.mutableShard??0)<=(t.nomination??0)+30);
      assert((t.journalWait??0)+(t.journalMotion??0)+(t.journalInsert??0)<=(t.journal??0)+30);
      if(Mode==='repin')assert(t.pins===t.attempts&&!t.backoff);
    }
    const describe=(samples)=>{
      const keys=['nomination','nativeShard','mutableShard','journal','journalWait','journalMotion','journalInsert','pin','backoff','staleWork'];
      const sum=k=>samples.reduce((total,v)=>total+(v.Trace[k]??0),0);
      return {n:samples.length,retried:samples.filter(v=>v.Trace.attempts>1).length,
        multiPin:samples.filter(v=>v.Trace.pins>1).length,attempts:sum('attempts'),
        pins:sum('pins'),stale:sum('staleAttempt'),journalStale:sum('journalStale'),
        handlerP95:q(samples.map(v=>v.HandlerUS),.95),
        ms:Object.fromEntries(keys.map(k=>[k,sum(k)/1000])),
        p95Ms:Object.fromEntries(keys.map(k=>[k,q(samples.map(v=>v.Trace[k]??0),.95)]))};
    };`],
 ["captureBusy:r.CaptureBusy,",`historyTimely:timely(r.HistoryUS),liveTimely:timely(r.LiveUS),
      history:describe(r.Profiles.filter(v=>!v.Live)),live:describe(r.Profiles.filter(v=>v.Live)),
      captureBusy:r.CaptureBusy,`],
 ["v.timelyAudits>base.timelyAudits","v.timelyAudits>=base.timelyAudits"],
 ["v.recallTimely>=base.recallTimely","v.historyTimely>=base.historyTimely&&v.liveTimely>=base.liveTimely"],
 ["?screen:null}));",`?screen:null,
      raceScreen:build==='race'&&v!==base?v.liveTimely>base.liveTimely&&v.historyTimely>=base.historyTimely&&v.captureTimely>=base.captureTimely:null}));`],
]){
  if(source.split(a).length!==2)throw Error('Missing repin scorer anchor: '+a);
  source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
