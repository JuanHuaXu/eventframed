import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('../goal8-archive-conflict-window-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url)",
  `new URL(${JSON.stringify(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url).href)})`],
 ["const arms=['mix25','mix50'];","const arms=['fifo-25','expiry-25'];"],
 [' ["block:i<4?1:2","block:i<2?1:2"],',` ["block:i<4?1:2","block:Math.floor(i/2)+1"],
 ["const sequence=[...arms,...arms.toReversed()];","const sequence=[...arms,...arms.toReversed(),'fifo-50','expiry-50','expiry-50','fifo-50'];"],
 ["const byStatus={completed:[],stale:[],failed:[]};","const byStatus={completed:[],stale:[],failed:[],expired:[]};let lateCompleted=0,alreadyLateAtStart=0;"],
 ["completed|stale|failed","completed|stale|failed|expired"],
 ["byStatus[m[1]].push(+m[4]);","if(m[1]==='expired')assert(Mode.startsWith('expiry-')&&+m[3]===0&&+m[4]>=25000);if(m[1]==='completed'&&+m[4]>25000){lateCompleted++;if(+m[2]>=25000)alreadyLateAtStart++;}byStatus[m[1]].push(+m[4]);"],
 ["accepted:ages.length,","expired:byStatus.expired.length,lateCompleted,alreadyLateAtStart,accepted:ages.length,"],`],
 ['Mode==="mix25"','Mode.endsWith("-25")'],
 ['for(const v of stats)console.log(JSON.stringify(v));',`for(const v of stats){
    const base=stats.find(x=>x.block===v.block&&x.arm.startsWith("fifo-"));
    const auditRatio=v.timelyAudits/base.timelyAudits;
    const guard=v.captureTimely>=base.captureTimely&&v.historyTimely>=base.historyTimely&&
      v.liveTimely>=base.liveTimely&&auditRatio>=.95&&v.ackMs<=1.1*base.ackMs&&v.recallP99<=1.1*base.recallP99;
    console.log(JSON.stringify({...v,schedule:[17,31,53,79][v.block-1],
      pairGuard:v===base?null:guard,auditGain5:v===base?null:auditRatio>=1.05,auditRatio}));
   }`.replaceAll('\n',' ')],
]){
 if(source.split(a).length!==2)throw Error('Missing audit expiry scorer anchor: '+a);
 source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
