import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2];
const prev=new URL('../goal8-image-cutoff-v1/score.mjs',import.meta.url);
let code=readFileSync(prev,'utf8');
assert.equal(code.split('import.meta.url').length,3);
code=code.replaceAll('import.meta.url',JSON.stringify(prev.href));
for(const [a,b] of [
  ['(control|prune)-','(control|late)-'],
  ["['control','prune','prune','control']","['control','late','late','control']"],
  ["    if(r.arm==='control')assert(first.all.skippedImages+resumed.all.skippedImages===0);",'' ],
]){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,b);
}
let rows=[],show=console.log;
try{
  console.log=s=>rows.push(JSON.parse(s));
  await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}finally{console.log=show;}
let i=0;
for(const build of ['ordinary','race']){
  const raw=readFileSync(join(dir,build+'.txt'),'utf8');
  assert(raw.includes('--- PASS: TestResearchRankHydrateParity'));
  assert(raw.includes('RANK_HYDRATE_PARITY strict=true ties=true replacement=true incomplete_search=true witness_fallback=true'));
  let offers=new Map();
  for(const line of raw.split('\n')){
    const s=line.match(/LAB_RECALL_OFFER_PHASE (.+)$/);
    if(s){
      const q=JSON.parse(s[1]);
      assert(!offers.has(q.ID));
      offers.set(q.ID,q.Phases);
    }
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const r=rows[i++],offer=JSON.parse(m[1]);
    assert.equal(r.build,build);
    assert.equal(r.arm,offer.First.Arm);
    const names=['raw_ranked','raw_global_hydrated','raw_image_fallback','raw_full_fallback'];
    function summarise(label,items){
      const accum=()=>Object.fromEntries(names.map(x=>[x,0]));
      const out={live:accum(),historical:accum()};
      for(const v of items.Recall){
        const id=label+'-'+String(v.Index).padStart(3,'0'),p=offers.get(id);
        assert(offers.delete(id));
        const a=out[v.Live?'live':'historical'];
        for(const k of names)a[k]+=p[k]??0;
      }
      for(const a of Object.values(out)){
        assert(a.raw_global_hydrated<=a.raw_ranked);
        if(r.arm==='control')assert(Object.values(a).every(n=>n===0));
      }
      return out;
    }
    assert.equal(offers.size,800);
    r.hydrate={first:summarise('first',offer.First),resumed:summarise('resumed',offer.Resumed)};
    assert.equal(offers.size,0);
    console.log(JSON.stringify(r));
  }
  assert.equal(offers.size,0);
}
assert.equal(i,8);
