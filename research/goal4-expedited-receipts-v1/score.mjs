import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const [first,repeat]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p)));
const strip=x=>JSON.stringify(x,(k,v)=>['ns','timeRatio'].includes(k)?undefined:v);
if(repeat)assert.equal(strip(first),strip(repeat));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const result=[];
for(const family of ['abrupt','gated','gradual','weak-abrupt'])for(const route of ['selected','late','reserved','all']){
 const group=first.cells.filter(c=>c.family===family&&c.route===route);
 assert.equal(group.length,8);
 for(const c of group){
  const match=first.cells.find(o=>o.family===family&&o.kind===c.kind&&o.world===c.world&&o.route==='late');
  assert.deepEqual(c.rows.map(r=>[r.seed,r.pair.labels]),match.rows.map(r=>[r.seed,r.pair.labels]));
 }
 const forward=group.filter(c=>c.world==='main-triple'),other=group.filter(c=>c.world!=='main-triple'),rows=forward.flatMap(c=>c.rows);
 const arms={};
 for(const a of ['fixedCap','tripleQuad']){
  const early=forward.map(({summary:s})=>s.pair.early-s[a].early),later=forward.map(({summary:s})=>s.pair.late-s[a].late);
  const vsLate=forward.map(c=>{
   const b=first.cells.find(o=>o.family===family&&o.kind===c.kind&&o.world===c.world&&o.route==='late');
   return b.summary[a].early-c.summary[a].early;
  });
  const pairVsLate=forward.map(c=>{
   const b=first.cells.find(o=>o.family===family&&o.kind===c.kind&&o.world===c.world&&o.route==='late');
   return b.summary.pair.early-c.summary.pair.early;
  });
  const time=Math.max(...[first,repeat].filter(Boolean).flatMap(run=>run.cells.filter(c=>c.family===family&&c.route===route).map(c=>c.summary[a].timeRatio)));
  arms[a]={early,later,vsLate,pairVsLate,recovery:early.filter((g,i)=>g>=.003&&later[i]>=.005).length,
   harm:Math.max(...other.flatMap(({summary:s})=>['early','late'].map(k=>s[a][k]-s.pair[k]))),
   retention:forward.filter(({summary:s})=>s.pair.late-s[a].late>=.5*Math.max(0,s.pair.late-s.scout.late)).length,
   time,bytes:Math.max(...group.map(c=>c.summary[a].bytes))};
 }
 result.push({family,route,earlyReceipts:mean(rows.map(r=>r.earlyReceipts)),attempts:mean(rows.map(r=>r.attempts)),accelerated:mean(rows.map(r=>r.accelerated)),arms});
}
console.log(JSON.stringify(result,null,2));
