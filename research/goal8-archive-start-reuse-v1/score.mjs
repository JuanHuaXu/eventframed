import {readFileSync} from 'node:fs';

let source=readFileSync(new URL('../goal8-archive-start-parallel-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url)",
  `new URL(${JSON.stringify(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url).href)})`],
 ["const arms=['serial','parallel'];","const arms=['parse2','reuse2','reuse4'];"],
 ["block:i<2?1:2","block:i<3?1:2"],
 ["x.arm==='serial'","x.arm==='parse2'"],
 ["assert(s.archivedVerify>0&&s.startupRecycle>0&&s.metaOpen>0&&s.serviceInit>0);",`assert(s.archivedVerify>0&&s.startupRecycle>0&&s.metaOpen>0&&s.serviceInit>0);
    if(Mode==='parse2')assert(s.availability>0);
    else assert(s.availability<1000,'availability witnesses not reused');`],
]){
 if(source.split(a).length!==2)throw Error('Missing availability scorer anchor: '+a);
 source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
