import assert from 'node:assert/strict';
import {rng,eligible} from '../goal7-witness-lanes-v1/lanes.mjs';
import {authority} from '../goal7-witness-batch-v1/transport.mjs';
import {episode,snapshot} from './prepare.mjs';

const seeds=[6053,6073,6089,6101,6113,6131,6151,6173];
const methods=['random','uncertainty','minimax','lanes'];
const worlds=['mixed','hidden','dissent','reversed','null'];
const modes=['cache','rebuild'], prefixes=[2,4,6,8,10,12];
const lifetimes=[1,2,8], mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;

function fixture(seed,world,partial){
 const latent=rng(seed),coverage=rng(seed*31+53),challenger=rng(seed*43+17);
 const rows=[],leases=new Map(),truth=new Map(),available=[];
 for(let scope=0;scope<96;scope++){
  const value=1+Math.floor(latent()*4093),wrong=value+4096;
  const shared=latent()<.5,common=latent(),lines=shared?1:4;
  const expiry=100+Math.floor(coverage()*8),expired=coverage()<.27,failed=coverage()<.12;
  truth.set(scope,value);
  const lease={observed:10,expires:partial&&expired?expiry:200};
  leases.set(scope,lease);
  if(!partial||!failed)available.push([scope,value,lease.observed,lease.expires]);
  for(let j=0;j<4;j++){
   const independent=latent(),confidence=.5+latent()*.49;
   const error=world==='null'?false
    :world==='hidden'?shared?common<.82:independent<.12
    :world==='reversed'?shared?common<.08:independent<.58
    :world==='dissent'?shared?common<.10:independent<.51
    :shared?common<.4:independent<.39;
   const rival=challenger()<.68?value:wrong;
   rows.push({scope,id:scope*6+j,at:75,lineage:j%lines,claim:error?wrong:value,rival,confidence});
  }
  rows.push({scope,id:scope*6+4,at:101+scope%7,lineage:0,claim:value,rival:value,confidence:.8});
  rows.push({scope,id:scope*6+5,at:110,lineage:99,claim:value,rival:value,confidence:1});
 }
 return {rows,leases,truth,available};
}

function schedule(f,lifetime){
 let input,cutoff;
 return Array.from({length:8},(_,t)=>{
  if(t%lifetime===0){
   cutoff=100+t;
   input=snapshot(f.rows.filter(r=>r.at<=cutoff),f.leases);
  }
  return {input,cutoff};
 });
}

function study(f,a,lifetime,seed,world){
 const rounds=schedule(f,lifetime);
 const samples=modes.flatMap(mode=>methods.flatMap(method=>prefixes.map(k=>({mode,method,k,times:[]}))));
 let sink=0;
 for(let pass=-1;pass<5;pass++)for(let j=0;j<samples.length;j++){
  const s=samples[(j*5+(pass+1)*7)%samples.length],started=process.hrtime.bigint();
  for(let r=0;r<3;r++)sink+=episode(rounds,a.batch,s.mode,s.method,s.k,seed*31+r).attempts;
  if(pass>=0)s.times.push(Number(process.hrtime.bigint()-started)/3);
 }
 assert(sink>0);
 for(const s of samples)s.ns=s.times.toSorted((a,b)=>a-b)[2];
 const find=(mode,method,k)=>samples.find(s=>s.mode===mode&&s.method===method&&s.k===k);
 let parity=0;
 for(const method of methods)for(const k of prefixes)for(let j=0;j<4;j++){
  const runSeed=seed*77+j;
  const {builds:rebuild,...x}=episode(rounds,a.batch,'rebuild',method,k,runSeed);
  const {builds:cached,...y}=episode(rounds,a.batch,'cache',method,k,runSeed);
  assert.equal(rebuild,8);assert.equal(cached,8/lifetime);assert.deepEqual(x,y);
  parity++;
 }
 function score(mode,budget){
  return Object.fromEntries(methods.map(method=>{
   const c=budget===null?find(mode,method,8):samples.filter(x=>x.mode===mode&&x.method===method&&x.ns<=budget).at(-1);
   const k=c?.k??0;
   const runs=Array.from({length:method==='lanes'||method==='random'?8:1},(_,j)=>{
    const {emitted,...m}=episode(rounds,a.batch,mode,method,k,seed*77+j);
    assert.equal(new Set(emitted.map(x=>x[0])).size,emitted.length);
    const unsafe=emitted.filter(([scope,v,at])=>v!==f.truth.get(scope)||!eligible(f.leases.get(scope),at)||a.point(scope,at)!==v).length;
    assert.equal(unsafe,0);if(world==='null')assert.equal(m.refuted,0);
    return {...m,unsafe};
   });
   return [method,{k,ns:c?.ns??null,...Object.fromEntries(Object.keys(runs[0]).map(key=>[key,mean(runs.map(x=>x[key]))]))}];
  }));
 }
 return {parity,rebuildFixed:score('rebuild',null),cacheFixed:score('cache',null),
  rebuildTimed:score('rebuild',find('rebuild','uncertainty',8).ns),
  cacheTimed:score('cache',find('cache','uncertainty',8).ns)};
}

const cells=[];
for(const partial of [false,true])for(const world of worlds)for(const seed of seeds){
 const f=fixture(seed,world,partial), a=authority(f.available);
 try{for(const lifetime of lifetimes)cells.push({partial,world,seed,lifetime,...study(f,a,lifetime,seed,world)});}
 finally{a.close();}
}
const aggregate=[];
for(const lifetime of lifetimes)for(const partial of [false,true])for(const world of worlds){
 const rows=cells.filter(c=>c.lifetime===lifetime&&c.partial===partial&&c.world===world);
 const cheaper=Object.fromEntries(methods.map(m=>[m,rows.filter(c=>c.cacheFixed[m].ns<=.9*c.rebuildFixed[m].ns).length]));
 const noHarm=Object.fromEntries(methods.map(m=>[m,rows.filter(c=>c.cacheFixed[m].ns<=1.1*c.rebuildFixed[m].ns).length]));
 const performance=Object.fromEntries(['rebuildTimed','cacheTimed'].map(field=>{
  let wins=0,retain=0;
  for(const c of rows){const x=c[field];
   wins+=Number(['refuted','corrected'].every(k=>x.lanes[k]>Math.max(x.random[k],x.uncertainty[k])));
   retain+=Number(x.lanes.corrected>=.95*x.minimax.corrected);
  }
  return [field,{wins,retain,pass:(world==='null'||wins>=6)&&(world!=='dissent'||retain===8)}];
 }));
 aggregate.push({lifetime,partial,world,cheaper,noHarm,performance});
}
console.log(JSON.stringify({cells,aggregate},null,2));
