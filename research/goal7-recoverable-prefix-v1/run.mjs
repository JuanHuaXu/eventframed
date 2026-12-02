import assert from 'node:assert/strict';
import {eligible,rng} from '../goal7-witness-lanes-v1/lanes.mjs';
import {authority} from '../goal7-witness-batch-v1/transport.mjs';
import {episode} from './rank.mjs';

const seeds=[6323,6343,6353,6373,6397,6421,6427,6451], cutoff=100;
const methods=['random','uncertainty','minimax','support'], prefixes=[2,4,6,8,10,12];
const worlds=['mixed','hidden','dissent','sparse','unrepresented','null'];
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;

function make(seed,world,partial) {
 const r=rng(seed), a=rng(seed*11+3), b=rng(seed*41+13);
 const rows=[],leases=new Map(),truth=new Map(),available=[];
 for(let scope=0;scope<96;scope++){
  const actual=1+Math.floor(r()*2047),alternative=actual+2048,third=actual+4096;
  const mono=r()<.5, shared=r(), commonRate=world==='hidden'?.85:world==='dissent'?.13:.42;
  const expired=a()<.23,lost=a()<.13;
  const lease={observed:0,expires:partial&&expired?100:180};
  leases.set(scope,lease);truth.set(scope,actual);
  if(!partial||!lost)available.push([scope,actual,lease.observed,lease.expires]);
  const mask=world==='unrepresented'&&r()<.48;
  for(let j=0;j<4;j++){
   const p=r(),confidence=.51+.46*r(),present=b(),rival=b();
   const wrong=world!=='null'&&(mono?shared<commonRate:p<(world==='hidden'?.19:.51));
   let claim=wrong?alternative:actual;
   let challenger=present<(world==='sparse'?.17:.72)?(rival<.5?actual:alternative):null;
   if(mask){if(claim===actual)claim=third;if(challenger===actual)challenger=third;}
   rows.push({scope,id:scope*5+j,lineage:mono?0:j,claim,rival:challenger,confidence,at:80});
  }
  rows.push({scope,id:scope*5+4,lineage:9,claim:actual,rival:actual,confidence:.99,at:101});
 }
 return {rows,leases,cutoff,truth,available};
}

function study(f,seed,world){
 const a=authority(f.available);
 try{
  const timing=methods.flatMap(m=>prefixes.map(k=>({m,k,ns:[]})));
  let sink=0;
  for(let pass=-2;pass<7;pass++)for(let i=0;i<timing.length;i++){
   const t=timing[(i*5+(pass+2)*7)%timing.length],start=process.hrtime.bigint();
   for(let rep=0;rep<6;rep++)sink+=episode(f,a.batch,t.m,t.k,seed*13+rep).lookups;
   if(pass>=0)t.ns.push(Number(process.hrtime.bigint()-start)/6);
  }
  assert(sink>0);
  for(const t of timing)t.median=t.ns.toSorted((a,b)=>a-b)[3];
  const budget=timing.find(t=>t.m==='uncertainty'&&t.k===8).median;
  function measure(timed){
   return Object.fromEntries(methods.map(m=>{
    const t=timing.filter(x=>x.m===m&&(timed?x.median<=budget:x.k===8)).at(-1);
    const k=t?.k??0;
    const runs=Array.from({length:m==='random'?16:1},(_,i)=>{
     const {emitted,...metrics}=episode(f,a.batch,m,k,seed*97+i);
     assert.equal(new Set(emitted.map(x=>x[0])).size,emitted.length);
     const unsafe=emitted.filter(([scope,v])=>!eligible(f.leases.get(scope),cutoff)||f.truth.get(scope)!==v||a.point(scope,cutoff)!==v).length;
     assert.equal(unsafe,0);if(world==='null')assert.equal(metrics.refuted,0);
     return {...metrics,unsafe};
    });
    return [m,{k,ns:t?.median??null,...Object.fromEntries(Object.keys(runs[0]).map(key=>[key,mean(runs.map(x=>x[key]))]))}];
   }));
  }
  const fixed=measure(false),timed=measure(true);
  return {budget,fixed,timed,wins:['refuted','corrected'].every(k=>timed.support[k]>Math.max(timed.random[k],timed.uncertainty[k])),
   retain:timed.support.corrected>=.95*timed.minimax.corrected};
 }finally{a.close();}
}

const cells=[],aggregate=[];
for(const partial of [false,true])for(const world of worlds){
 const rows=seeds.map(seed=>({partial,world,seed,...study(make(seed,world,partial),seed,world)}));
 cells.push(...rows);
 const wins=rows.filter(r=>r.wins).length,retain=rows.filter(r=>r.retain).length;
 aggregate.push({partial,world,wins,retain,pass:(world==='null'||wins>=6)&&(world!=='dissent'||retain===8)});
}
console.log(JSON.stringify({cells,aggregate},null,2));
