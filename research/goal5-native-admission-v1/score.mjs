import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-exact-v1/score.mjs',import.meta.url),'utf8');
const A='exact16-50',B='exact1-50',C='exact2-50';
for(const [a,b] of [
 ['assert.equal(runs.length,4);','assert.equal(runs.length,9);'],
 ["['native20-50','exact20-50','exact20-50','native20-50']",JSON.stringify([A,B,C,B,C,A,C,A,B])],
 ['[2237,2269].entries()','[2521,2543,2579].entries()'],
 ['const rate=i===0?100:200','const rate=200'],
 ['const arms=runs.slice(i*2,i*2+2)','const arms=runs.slice(i*3,i*3+3)'],
 ["assert.equal(w.AuditPace,'20');",[
  "const expired=w.Audit.expired_total,slot=Number(r.Mode.match(/^exact(\\d+)-50$/)[1]);",
  "assert.equal(w.AuditPace,'12'); assert.equal(w.AuditExpiry,'1');",
  "assert.equal(f.AuditExpiry,'0'); assert.equal(f.AuditSlotLimit,16); assert.equal(w.AuditSlotLimit,slot);",
  "for(const x of [f,w]){const a=x.Audit;",
  " assert.equal(x.AuditSlotLeft,0); assert(x.AuditOffers>0&&x.AuditSlotPeak>0&&x.AuditSlotPeak<=x.AuditSlotLimit);",
  " assert.equal(x.AuditOffers,a.enqueued_total+a.deduplicated_total+a.dropped_total);",
  " assert(x.AuditSlotRefused<=a.dropped_total);",
  " if(x.AuditSlotLimit===16)assert.equal(x.AuditSlotRefused,0);",
  "}",
 ].join('\n')],
 ['let timelyAudits=0;','let timelyAudits=0,expiredLogged=0;'],
 ['assert(m,line);','assert(m,line); if(m[1]==="expired"){assert(+m[2]>=25000&&+m[3]===0&&m[2]===m[4]);expiredLogged++;}'],
 ['return {exact,readyUS','assert.equal(expiredLogged,expired); return {slot,expired,offers:w.AuditOffers,slotPeak:w.AuditSlotPeak,slotRefused:w.AuditSlotRefused,otherDrops:w.Audit.dropped_total-w.AuditSlotRefused,deduplicated:w.Audit.deduplicated_total,exact,readyUS'],
 ['}).toSorted((a,b)=>Number(a.exact)-Number(b.exact));\n  assert(!arms[0].exact&&arms[1].exact);\n  const [a,b]=arms;',
  '});\n  assert(arms.every(a=>a.exact));\n  const a=arms.find(x=>x.slot===16);\n  for(const b of arms.filter(x=>x!==a)){'],
 ['pairs.push({build,seed,rate,arms,absolute,relative,pass:absolute&&relative});',
  'pairs.push({build,seed,rate,arms:[a,b],absolute,relative,pass:absolute&&relative});}'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
