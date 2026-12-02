import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-exact-v1/score.mjs',import.meta.url),'utf8');
const A='exactfull-50',B='exactnominate-50',C='exactoff-50';
for(const [a,b] of [
 ['assert.equal(runs.length,4);','assert.equal(runs.length,9);'],
 ["['native20-50','exact20-50','exact20-50','native20-50']",JSON.stringify([A,B,C,B,C,A,C,A,B])],
 ['[2237,2269].entries()','[2609,2621,2657].entries()'],
 ['const rate=i===0?100:200','const rate=200'],
 ['const arms=runs.slice(i*2,i*2+2)','const arms=runs.slice(i*3,i*3+3)'],
 ["assert.equal(w.AuditPace,'20');",[
  "const cut=r.Mode.match(/^exact(full|nominate|off)-50$/)[1];",
  "assert.equal(w.AuditPace,'12'); assert.equal(w.AuditExpiry,'1'); assert.equal(w.AuditCut,cut);",
  "assert.equal(f.AuditExpiry,'0'); assert.equal(f.AuditCut,'full'); assert.equal(f.AuditSlotLimit,16); assert.equal(w.AuditSlotLimit,2);",
  "for(const x of [f,w]){const a=x.Audit; assert(x.AuditEligible>0&&x.AuditEligible>=x.AuditOffers);",
  " assert.equal(x.AuditSlotLeft,0); assert(x.AuditSlotPeak<=x.AuditSlotLimit);",
  " if(x.AuditCut==='full'){assert(x.AuditSlotPeak>0&&a.enqueued_total>0);assert.equal(x.AuditOffers,a.enqueued_total+a.deduplicated_total+a.dropped_total);}",
  " else {assert.equal(a.enqueued_total+a.deduplicated_total+a.dropped_total+x.AuditSlotPeak,0); if(x.AuditCut==='off')assert.equal(x.AuditOffers,0);else assert(x.AuditOffers>0);}",
  "}",
 ].join('\n')],
 ['assert.equal(r.ResumedAudit.length,w.Audit.enqueued_total);',
  'const auditLog=r.ResumedAudit??[]; if(cut==="full")assert(Array.isArray(r.ResumedAudit)); assert.equal(auditLog.length,w.Audit.enqueued_total);'],
 ['for(const line of r.ResumedAudit){','for(const line of auditLog){'],
 ['return {exact,readyUS','return {cut,eligible:w.AuditEligible,nominations:w.AuditOffers,refused:w.AuditSlotRefused,expired:w.Audit.expired_total,exact,readyUS'],
 ['}).toSorted((a,b)=>Number(a.exact)-Number(b.exact));\n  assert(!arms[0].exact&&arms[1].exact);\n  const [a,b]=arms;',
  '});\n  assert(arms.every(a=>a.exact));\n  const [full,nominate,off]=["full","nominate","off"].map(cut=>arms.find(a=>a.cut===cut));\n  const serving=x=>x.captureTimely===160&&x.historyTimely===n/2&&x.liveTimely===n/2;\n  const absolute=x=>serving(x)&&x.ackUS<=100000;\n  const delta=(a,b)=>Object.fromEntries(["historyTimely","liveTimely","recallP99US","captureP99US","ackUS"].map(key=>[key,a[key]===null||b[key]===null?null:b[key]-a[key]]));\n  pairs.push({build,seed,rate,arms:[full,nominate,off],serving:[full,nominate,off].map(serving),absolute:[full,nominate,off].map(absolute),withoutQueueAndExecution:delta(full,nominate),withoutPreparation:delta(nominate,off)});'],
 ['  const absolute=b.captureTimely===160&&b.historyTimely===n/2&&b.liveTimely===n/2&&b.ackUS<=100000;\n  const relative=b.captureTimely>=a.captureTimely&&b.historyTimely>=a.historyTimely&&\n   b.liveTimely>=a.liveTimely&&b.recallP99US!==null&&a.recallP99US!==null&&\n   b.recallP99US<=1.10*a.recallP99US&&b.ackUS<=1.10*a.ackUS&&b.timelyAudits>=.95*a.timelyAudits;\n  pairs.push({build,seed,rate,arms,absolute,relative,pass:absolute&&relative});',''],
 ['console.log(JSON.stringify({pairs,pass:pairs.every(p=>p.pass)},null,2));','console.log(JSON.stringify({pairs},null,2));'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
