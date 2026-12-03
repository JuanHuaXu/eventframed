import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const clocks=['aligned','shifted'];
const totals={};
for(const clock of clocks){
  const r=JSON.parse(readFileSync(join(root,clock,'summary.json'),'utf8'));
  assert.equal(r.clock,clock);
  assert.equal(Object.keys(r.pairs).length,2);
  totals[clock]={};
  for(const name of ['stock','cut','decision','combined']){
    const x=Object.values(r.waves).map(w=>w[name]);
    const total=f=>x.reduce((sum,v)=>sum+f(v),0);
    totals[clock][name]={misses:total(w=>w.service.audit.late),timely:total(w=>w.worker.timely),
      relative:name==='stock'?null:Object.values(r.pairs).filter(w=>w[name].relative).length,
      absolute:x.filter(w=>w.freshNS<=1e8&&['capture','recall','audit'].every(k=>w.service[k].late===0)).length};
  }
}
console.log(JSON.stringify(totals,null,2));
