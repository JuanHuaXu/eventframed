import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const expected=['hist-control','hist-lease','mixed-control','mixed-lease','mixed-lease','mixed-control','hist-lease','hist-control'];
async function prior(file){
  let src=readFileSync(new URL(file,import.meta.url),'utf8');
  const old="['staged','ragged','ragged','staged']";
  assert.equal(src.split(old).length,2);
  src=src.replace(old,JSON.stringify(expected));
  const results=[],log=console.log;
  try{
    console.log=line=>results.push(JSON.parse(line));
    await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
  }finally{console.log=log;}
  return results;
}
const serving=await prior('../goal8-resumed-load-v1/score.mjs');
const reclaim=await prior('../goal8-resumed-reclaim-v1/score.mjs');
assert.equal(serving.length,reclaim.length);
let i=0;
for(const build of ['ordinary','race']){
  const raw=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(raw.includes('CUTOFF_LEASE_GUARD equal=true unknown=true incomplete=true current=true old_exact=true sealed_pinned=true'));
  let drops=[];
  for(const line of raw.split('\n')){
    const d=line.match(/LAB_CUTOFF_DROPS (\d+) (\d+)$/);
    if(d)drops.push({earlyDrops:Number(d[1]),detachedUsed:Number(d[2])});
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]);
    const result=serving[i],phase=reclaim[i++];
    assert(result.arm===First.Arm&&phase.arm===First.Arm&&result.build===build);
    const active=First.Arm.endsWith('-lease'),mixed=First.Arm.startsWith('mixed-');
    assert.equal(drops.length,active?1:0);
    if(active)assert(drops[0].earlyDrops>0&&drops[0].detachedUsed>=result.audit.completed);
    for(const w of [First,Resumed]){
      assert.equal(w.Recall.filter(x=>x.Live).length,mixed?100:0);
      if(mixed)assert(w.Recall.some(x=>x.Live&&x.Valid&&x.LiveHits>0));
    }
    console.log(JSON.stringify({...result,...(drops[0]??{earlyDrops:0}),
      backoffMs:{first:phase.first.wrapper.pinBackoff,resumed:phase.resumed.wrapper.pinBackoff},
      reclaimMsPerRow:{first:phase.first.wrapperMsPerRow,resumed:phase.resumed.wrapperMsPerRow}}));
    drops=[];
  }
}
assert.equal(i,serving.length);
