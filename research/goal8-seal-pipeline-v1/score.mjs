import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const path=new URL('../goal8-resumed-load-v1/score.mjs',import.meta.url);
let src=readFileSync(path,'utf8');
const old="['staged','ragged','ragged','staged']";
assert.equal(src.split(old).length,2);
src=src.replace(old,"['control','pipeline','pipeline','control']");
const serving=[],show=console.log;
try{
  console.log=l=>serving.push(JSON.parse(l));
  await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
}finally{console.log=show;}

let i=0;
for(const build of ['ordinary','race']){
  const raw=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(raw.includes('SEAL_PIPELINE_GUARD orphan=true mismatched=true exact_adopt=true payloads=true'));
  let events=[],samples=[];
  for(const l of raw.split('\n')){
    const m=l.match(/^\s+LAB_SEAL_PREP (start|miss|adopt) (\d+) (\d+)$/);
    if(m)events.push({name:m[1],first:+m[2],size:+m[3]});
    if(l.trim().startsWith('{')&&l.includes('"kind":"seal_batch"')){
      const s=JSON.parse(l.trim());
      if(s.msg==='sealed image build sample')samples.push(s);
    }
    if(!l.includes('RESUMED_MIXED_LOAD '))continue;
    const row=serving[i++];
    assert(row.build===build);
    const starts=events.filter(e=>e.name==='start');
    const adopted=events.filter(e=>e.name==='adopt');
    const misses=events.filter(e=>e.name==='miss');
    const prepLog=samples.filter(s=>'adopt' in s.us);
    assert(prepLog.length===adopted.length);
    if(row.arm==='control')assert.equal(events.length,0);
    else{
      assert(starts.length>=adopted.length+misses.length&&adopted.length>0);
      for(const e of [...adopted,...misses])assert(starts.some(s=>s.first===e.first&&s.size===e.size));
    }
    const t=Date.parse(row.resumed.readyWall);
    const chosen=prepLog.filter(s=>Date.parse(s.time)>=t&&Date.parse(s.time)<t+2475);
    console.log(JSON.stringify({...row,prep:{starts:starts.length,adopted:adopted.length,misses:misses.length,
      discardedAtStepBoundary:starts.length-adopted.length-misses.length,
      resumedAdopted:chosen.length,resumedRows:chosen.reduce((n,s)=>n+s.rows,0),
      resumedAdoptMs:chosen.reduce((n,s)=>n+s.us.adopt,0)/1000}}));
    events=[];samples=[];
  }
}
assert.equal(i,serving.length);
