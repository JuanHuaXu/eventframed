import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let s=readFileSync(new URL('../goal5-native-exact-v1/score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['assert.equal(runs.length,4);','assert.equal(runs.length,8);'],
 ["['native20-50','exact20-50','exact20-50','native20-50']",
  "['exact20-50','native20-50','native20-50','exact20-50','native20-50','exact20-50','exact20-50','native20-50']"],
 ['[2237,2269].entries()','[2309,2339,2351,2381].entries()'],
 ['const rate=i===0?100:200','const rate=i<2?100:200'],
 ['assert(r.ReadyUS>0&&r.AckUS>=r.ReadyUS);',
  'assert(r.ReadyUS>0&&r.AckUS>=r.ReadyUS); assert(w.Startup.archivedVerify>0&&w.Startup.archive>=w.Startup.archivedVerify);'],
 ['return {exact,readyUS:r.ReadyUS,ackUS:r.AckUS,',
  'return {exact,readyUS:r.ReadyUS,ackUS:r.AckUS,readyToAckUS:r.AckUS-r.ReadyUS,archiveUS:w.Startup.archive,archivedVerifyUS:w.Startup.archivedVerify,'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
