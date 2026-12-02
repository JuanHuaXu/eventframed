import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const expected=['historical','mixed','mixed','historical'];
const base=new URL('../goal8-resumed-load-v1/score.mjs',import.meta.url);
let src=readFileSync(base,'utf8');
const previous="['staged','ragged','ragged','staged']";
assert.equal(src.split(previous).length,2);
src=src.replace(previous,JSON.stringify(expected));
const serving=[],print=console.log;
try{
  console.log=l=>serving.push(JSON.parse(l));
  await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
}finally{console.log=print;}

function nanos(stamp){
  const m=stamp.match(/^(.*?)(?:\.(\d+))?Z$/);
  assert(m,stamp);
  return BigInt(Date.parse(m[1]+'Z'))*1000000n+BigInt((m[2]??'').padEnd(9,'0').slice(0,9));
}
function wave(w,reads,pins,mixed){
  const start=nanos(w.ReadyWall);
  const route=reads.filter(x=>x.at>=start&&x.at<start+4000000000n);
  const refusals=pins.filter(x=>x.at>=start&&x.at<start+2475000000n);
  const summarize=live=>{
    const r=route.filter(x=>x.live===live);
    return {observed:r.length,carriedAppend:r.filter(x=>x.size>0).length,
      someEligible:r.filter(x=>x.ok>0).length,onlyTooNew:r.filter(x=>x.size>0&&x.ok===0).length};
  };
  assert.equal(w.Recall.filter(x=>x.Live).length,mixed?100:0);
  const positive=w.Recall.filter(x=>x.Live&&x.Valid&&x.LiveHits>0).length;
  if(mixed)assert(positive>0&&summarize(true).someEligible>0);
  return {historical:summarize(false),live:summarize(true),liveWithNewResult:positive,
    pinObservations:{total:refusals.length,onlyTooNew:refusals.filter(x=>x.old>0&&x.eligible===0&&x.idle===0&&x.current===0).length,
      eligibleReader:refusals.filter(x=>x.eligible>0).length,
      anotherOrNoObservedHolder:refusals.filter(x=>x.eligible===0&&!(x.old>0&&x.idle===0&&x.current===0)).length}};
}
let scoreIndex=0;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  let reads=[],pins=[];
  for(const l of log.split('\n')){
    const r=l.match(/LAB_CUTOFF_ROUTE (\d+) (-?\d+) (\d+) (\d+)$/);
    if(r){
      assert(+r[4]<=+r[3]);
      reads.push({at:BigInt(r[1]),live:+r[2]>1700000100,size:+r[3],ok:+r[4]});
    }
    const p=l.match(/LAB_CUTOFF_PIN (\d+) \S+ (\d+) (\d+) (\d+) (\d+)$/);
    if(p)pins.push({at:BigInt(p[1]),old:+p[2],eligible:+p[3],idle:+p[4],current:+p[5]});
    const m=l.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]),score=serving[scoreIndex++];
    assert(build===score.build&&First.Arm===score.arm);
    const mixed=First.Arm==='mixed';
    console.log(JSON.stringify({...score,trace:{first:wave(First,reads,pins,mixed),
      resumed:wave(Resumed,reads,pins,mixed)}}));
    reads=[];pins=[];
  }
}
assert.equal(scoreIndex,serving.length);
