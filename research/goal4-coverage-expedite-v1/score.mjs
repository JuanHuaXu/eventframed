import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
const dir=process.argv[2]??'.';
function read(n){
  const p=join(dir,n+'.json');
  return JSON.parse(existsSync(p)?readFileSync(p,'utf8'):gunzipSync(readFileSync(p+'.gz')).toString());
}
const first=read('summary'),repeat=read('repeat');
const arms=['fixedCap','tripleQuad'];
const strip=x=>JSON.stringify(x,(k,v)=>['ns','planningNS','timeRatio'].includes(k)?undefined:v);
assert.equal(first.cells.length,128);
assert.equal(strip(first),strip(repeat));
const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const byKey=x=>[x.family,x.kind,x.world,x.method].join('/');
const med=xs=>xs.toSorted((a,b)=>a-b)[(xs.length-1)>>1];
for(const c of first.cells){
  const late=first.cells.find(x=>byKey(x)===byKey({...c,method:'late'}));
  assert.equal(c.rows.length,64);
  for(const [i,r] of c.rows.entries()){
    assert.equal(r.seed,late.rows[i].seed);
    assert.equal(r.pair.labels,late.rows[i].pair.labels);
    assert.equal(r.fixedCap.labels,r.pair.labels);
    assert.equal(r.tripleQuad.labels,r.pair.labels);
    assert.equal(r.attempts,c.method==='late'?0:15);
    assert(r.accelerated<=r.attempts);
  }
}
const groups=[],families=['abrupt','gated','gradual','weak-abrupt'];
for(const m of ['late','uniform','stop-random','coverage']){
  const cells=first.cells.filter(x=>x.method===m);
  const fore=cells.filter(c=>c.world==='main-triple'), other=cells.filter(c=>c.world!=='main-triple');
  const frows=fore.flatMap(c=>c.rows);
  groups.push({method:m,coverage:avg(frows.map(r=>r.occupied)),issueSlot:avg(frows.map(r=>r.chosenSlotTotal/15)),
    planningUS:med(frows.map(r=>r.planningNS))/1e3,accelerated:avg(frows.map(r=>r.accelerated)),
    earlyReceipts:avg(frows.map(r=>r.earlyReceipts)),
    families:families.map(f=>({family:f,arms:Object.fromEntries(arms.map(a=>{
      const c=fore.filter(x=>x.family===f);
      const early=c.map(({summary:s})=>s.pair.early-s[a].early),late=c.map(({summary:s})=>s.pair.late-s[a].late);
      return [a,{early,late,recovery:early.filter((g,i)=>g>=.003&&late[i]>=.005).length}];
    }))})),
    arms:Object.fromEntries(arms.map(a=>[
      a,{recovery:fore.filter(({summary:s})=>s.pair.early-s[a].early>=.003&&s.pair.late-s[a].late>=.005).length,
        harm:Math.max(...other.flatMap(({summary:s})=>['early','late'].map(k=>s[a][k]-s.pair[k]))),
        retention:fore.filter(({summary:s})=>s.pair.late-s[a].late>=.5*Math.max(0,s.pair.late-s.scout.late)).length,
        time:Math.max(...[first,repeat].flatMap(r=>r.cells.filter(c=>c.method===m).map(c=>c.summary[a].timeRatio))),
        bytes:Math.max(...cells.map(c=>c.summary[a].bytes)),
        absoluteEarlyAgainstLate:avg(fore.map(c=>first.cells.find(x=>byKey(x)===byKey({...c,method:'late'})).summary[a].early-c.summary[a].early))}
    ]))});
}
console.log(JSON.stringify(groups,null,2));
