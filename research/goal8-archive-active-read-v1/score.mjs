import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('../goal8-archive-conflict-window-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url)",
  `new URL(${JSON.stringify(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url).href)})`],
 ["const arms=['mix25','mix50'];","const arms=['native-25','receipt-25'];"],
 [' ["block:i<4?1:2","block:i<2?1:2"],',` ["block:i<4?1:2","block:Math.floor(i/2)+1"],
 ["const sequence=[...arms,...arms.toReversed()];","const sequence=[...arms,...arms.toReversed(),'native-50','receipt-50','receipt-50','native-50'];"],`],
 ['Mode==="mix25"','Mode.endsWith("-25")'],
 ['    const live=r.Profiles.filter(x=>x.Live);',`    const live=r.Profiles.filter(x=>x.Live);
    const sum=(samples,k)=>samples.reduce((a,x)=>a+(x.Trace[k]??0),0);
    const active=sum(live,"activeReceiptRead");
    const fallback=sum(live,"activeReceiptFallback");
    assert(Mode.startsWith("receipt-")?active>0:active+fallback===0);`],
 ['      windows:summarize(live),',`      active,fallback,activeMS:sum(live,"activeReceiptUS")/1000,
      mutableNativeMS:sum(live,"mutableShard")/1000,
      windows:summarize(live),`],
 ['for(const v of stats)console.log(JSON.stringify(v));',`for(const v of stats){
     const base=stats.find(x=>x.block===v.block&&x.arm.startsWith("native-"));
     const live=build==="race"?v.liveTimely>base.liveTimely:v.liveTimely>=base.liveTimely;
     const screen=v.captureTimely>=base.captureTimely&&v.historyTimely>=base.historyTimely&&live
      &&v.timelyAudits>=.95*base.timelyAudits&&v.ackMs<=1.1*base.ackMs&&v.recallP99<=1.1*base.recallP99;
     console.log(JSON.stringify({...v,pairScreen:v===base?null:screen}));
    }`.replaceAll('\n',' ')],
]){
 if(source.split(a).length!==2)throw Error('Missing active scorer anchor: '+a);
 source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
