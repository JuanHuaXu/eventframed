import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const d=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const median=x=>x.slice().sort((a,b)=>a-b)[x.length>>1];
function read(basename,want){
  const raw=readFileSync(join(d,basename),'utf8');
  assert.match(raw,/--- PASS: TestScopeAndFailClosed/);
  assert.match(raw,/--- PASS: TestNativeWitnessReplay/);
  const rows=raw.split('\n').filter(s=>s.startsWith('NATIVE_WITNESS ')).map(s=>JSON.parse(s.slice(15)));
  assert.equal(rows.length,want);
  const seen=new Set();
  return rows.map(({n,seed,dup,projections,digest,direct,grouped})=>{
    const k=[n,seed,dup].join('/');
    assert.ok(!seen.has(k));seen.add(k);
    assert.ok([96,768].includes(n)&&[98317,271993].includes(seed)&&[1,2,4].includes(dup));
    assert.match(digest,/^[0-9a-f]{64}$/);
    assert.equal(projections,48);
    for(const [x,c] of [[direct,48],[grouped,48/dup]]){
      assert.equal(x.length,7);
      for(const r of x){
        assert.equal(r.counter.calls,c);
        assert.ok(r.counter.native_ns>0&&r.elapsed_ns>=r.counter.native_ns);
      }
    }
    const directNS=median(direct.map(x=>x.elapsed_ns)), groupedNS=median(grouped.map(x=>x.elapsed_ns));
    return {n,seed,dup,projections,digest,directNS,groupedNS,speed:directNS/groupedNS,
      directNativeNS:median(direct.map(x=>x.counter.native_ns)),
      groupedNativeNS:median(grouped.map(x=>x.counter.native_ns)),nativeCalls:[48,48/dup]};
  });
}
const ordinary=read('ordinary.txt',12),race=read('race.txt',3);
assert.ok(race.every(x=>x.n===96&&x.seed===98317));
for(const x of race){
  const ref=ordinary.find(y=>x.n===y.n&&x.seed===y.seed&&x.dup===y.dup);
  assert.equal(x.digest,ref.digest);
}
console.log(JSON.stringify({ordinary,race,
  duplicatePass:ordinary.filter(x=>x.dup>1).every(x=>x.groupedNS<=.90*x.directNS),
  noDuplicatePass:ordinary.filter(x=>x.dup===1).every(x=>x.groupedNS<=1.05*x.directNS),
},null,2));
