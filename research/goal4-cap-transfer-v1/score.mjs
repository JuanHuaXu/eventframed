import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const [first,repeat]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p)));
if(repeat){
 const strip=x=>JSON.stringify(x,(k,v)=>['ns','timeRatio'].includes(k)?undefined:v);
 assert.equal(strip(first),strip(repeat));
}
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const result=[];
for(const family of ['abrupt','gated','gradual','weak-abrupt'])for(const route of ['ordinary','selected','late']){
 const set=first.cells.filter(c=>c.family===family&&c.route===route);
 assert.equal(set.length,8);
 const forward=set.filter(c=>c.world==='main-triple'),other=set.filter(c=>c.world!=='main-triple');
 const earlyReceipts=mean(forward.flatMap(c=>c.rows.map(r=>r.earlyReceipts)));
 const arms={};
 for(const a of ['rankGuard','fixedCap','balancedGuard']){
  const early=forward.map(({summary:s})=>s.pair.early-s[a].early);
  const late=forward.map(({summary:s})=>s.pair.late-s[a].late);
  const recovery=early.filter((g,i)=>g>=.003&&late[i]>=.005).length;
  const retention=forward.filter(({summary:s})=>s.pair.late-s[a].late>=.5*Math.max(0,s.pair.late-s.scout.late)).length;
  const harm=Math.max(...other.flatMap(({summary:s})=>['early','late'].map(w=>s[a][w]-s.pair[w])));
  const time=Math.max(...[first,repeat].filter(Boolean).flatMap(run=>run.cells.filter(c=>c.family===family&&c.route===route).map(c=>c.summary[a].timeRatio)));
  const bytes=Math.max(...set.map(c=>c.summary[a].bytes));
  arms[a]={early,late,recovery,retention,harm,time,bytes};
 }
 result.push({family,route,earlyReceipts,arms});
}
for(const c of first.cells.filter(c=>c.route==='selected')){
 const d=first.cells.find(d=>d.family===c.family&&d.world===c.world&&d.kind===c.kind&&d.route==='late');
 assert.deepEqual(c.rows.map(r=>[r.seed,r.fixedCap.labels]),d.rows.map(r=>[r.seed,r.fixedCap.labels]));
}
console.log(JSON.stringify(result,null,2));
