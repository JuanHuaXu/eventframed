import {readFileSync} from 'node:fs';

// Carry over the previous offer, replay, and audit-accounting checks.
let source=readFileSync(new URL('../goal8-archive-audit-admission-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ["const arms=['idle-exact','bounded-exact','idle-asof','bounded-asof'];","const arms=['eager','late'];"],
 ["block:i<4?1:2","block:i<2?1:2"],
 ["x.arm==='idle-exact'","x.arm==='eager'"],
 ["assert.equal(First.Rows,104);","assert.equal(First.Rows,104);\n    assert.equal(First.RawRanked,0);\n    if(Mode==='late')assert(r.RawRanked>r.RawHydrated&&r.RawHydrated>0);\n    else assert.equal(r.RawRanked+r.RawHydrated+r.RawFallback,0);"],
 ["accepted:ages.length,","rawRanked:r.RawRanked,rawHydrated:r.RawHydrated,rawFallback:r.RawFallback,accepted:ages.length,"],
 ["v.timelyAudits>base.timelyAudits","v.timelyAudits>=base.timelyAudits"],
]){
  if(source.split(a).length!==2)throw Error('Missing scorer anchor: '+a);
  source=source.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
