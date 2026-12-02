import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('../goal8-archive-conflict-window-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url)",
  `new URL(${JSON.stringify(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url).href)})`],
 ["const arms=['mix25','mix50'];","const arms=['immediate-25','wait-25'];"],
 [' ["block:i<4?1:2","block:i<2?1:2"],',` ["block:i<4?1:2","block:Math.floor(i/2)+1"],
 ["const sequence=[...arms,...arms.toReversed()];","const sequence=[...arms,...arms.toReversed(),'immediate-50','wait-50','wait-50','immediate-50'];"],`],
 ['Mode==="mix25"','Mode.endsWith("-25")'],
 ['    const live=r.Profiles.filter(x=>x.Live);',`    const live=r.Profiles.filter(x=>x.Live);
    const waits=r.Profiles.filter(x=>x.Trace.pendingWait);
    for(const {Live,Trace:t} of waits){
     assert(Live&&Mode.startsWith("wait-")&&t.pendingWait===1);
     assert((t.pendingExpired??0)+(t.pendingPublishedOrFailed??0)===1&&!t.pendingCanceled);
    }`],
 ['      windows:summarize(live),',`      wait:{n:waits.length,
       woke:waits.filter(x=>x.Trace.pendingPublishedOrFailed).length,
       expired:waits.filter(x=>x.Trace.pendingExpired).length,
       timely:waits.filter(x=>x.Result==="packet"&&x.OfferUS<100000).length,
       conflict:waits.filter(x=>x.Result==="conflict").length,
       p95Ms:q(waits.map(x=>x.Trace.pendingWaitUS??0),.95)},
      windows:summarize(live),`],
 ['for(const v of stats)console.log(JSON.stringify(v));',`for(const v of stats){
     const base=stats.find(x=>x.block===v.block&&x.arm.startsWith("immediate-"));
     const live=build==="race"?v.liveTimely>base.liveTimely:v.liveTimely>=base.liveTimely;
     const screen=v.captureTimely>=base.captureTimely&&v.historyTimely>=base.historyTimely&&live
      &&v.timelyAudits>=.95*base.timelyAudits&&v.ackMs<=1.1*base.ackMs&&v.recallP99<=1.1*base.recallP99;
     console.log(JSON.stringify({...v,pairScreen:v===base?null:screen}));
    }`.replaceAll('\n',' ')],
]){
 if(source.split(a).length!==2)throw Error('Missing pending wait scorer anchor: '+a);
 source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
