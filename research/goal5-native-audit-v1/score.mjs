import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-exact-v1/score.mjs',import.meta.url),'utf8');
const A='exact20-50',B='exact12-50',C='exactexp-50';
for(const [a,b] of [
 ['assert.equal(runs.length,4);','assert.equal(runs.length,9);'],
 ["['native20-50','exact20-50','exact20-50','native20-50']",JSON.stringify([A,B,C,B,C,A,C,A,B])],
 ['[2237,2269].entries()','[2411,2441,2473].entries()'],
 ['const rate=i===0?100:200','const rate=200'],
 ['const arms=runs.slice(i*2,i*2+2)','const arms=runs.slice(i*3,i*3+3)'],
 ["assert.equal(w.AuditPace,'20');",[
  "const expired=w.Audit.expired_total;",
  "assert.equal(w.AuditPace,r.Mode==='exact20-50'?'20':'12');",
  "assert.equal(w.AuditExpiry,r.Mode==='exactexp-50'?'1':'0');",
  "assert.equal(f.AuditExpiry,'0');",
  "if(w.AuditExpiry==='0')assert.equal(expired,0);",
 ].join('\n')],
 ['let timelyAudits=0;','let timelyAudits=0, expiredLogged=0;'],
 ['assert(m,line);','assert(m,line); if(m[1]==="expired"){assert(+m[2]>=25000&&+m[3]===0&&m[2]===m[4]);expiredLogged++;}'],
 ['return {exact,readyUS','assert.equal(expiredLogged,expired); return {mode:r.Mode,expired,exact,readyUS'],
 ['}).toSorted((a,b)=>Number(a.exact)-Number(b.exact));\n  assert(!arms[0].exact&&arms[1].exact);\n  const [a,b]=arms;',
  '});\n  assert(arms.every(a=>a.exact));\n  const a=arms.find(x=>x.mode==="exact20-50");\n  for(const b of arms.filter(x=>x!==a)){'],
 ['b.timelyAudits>=.95*a.timelyAudits','b.timelyAudits>=Math.max(a.timelyAudits+1,1.05*a.timelyAudits)'],
 ['pairs.push({build,seed,rate,arms,absolute,relative,pass:absolute&&relative});',
  'pairs.push({build,seed,rate,arms:[a,b],absolute,relative,pass:absolute&&relative});}'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
