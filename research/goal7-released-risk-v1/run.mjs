import assert from 'node:assert/strict';
import {choose,eligible,groupsFor,rng} from '../goal7-witness-lanes-v1/lanes.mjs';
import {authority} from '../goal7-witness-batch-v1/transport.mjs';
import {selectRisk} from './risk.mjs';

const seeds=[6197,6211,6221,6247,6269,6277,6301,6311],cutoff=100;
const worlds=['hidden','dissent','reversed','noisy','delayed','null'];
const methods=['random','uncertainty','minimax','risk','expected'],prefixes=[4,8,12,16,20,24];
const mean=xs=>xs.reduce((n,x)=>n+x,0)/xs.length, blank={lookups:0,absent:0,refuted:0,corrected:0,emitted:[]};

function fixture(seed,world,partial){
 const current=rng(seed),prior=rng(seed*29+17),avail=rng(seed*47+13);
 const rows=[],leases=new Map(),truth=new Map(),available=[],history=[];
 for(let id=0;id<24;id++)for(const cohort of [0,1]){
  const rate=cohort===0?.15:.75;
  const wrong=(prior()<rate)!==(world==='noisy'&&prior()<.25);
  history.push({id:id*2+cohort,cohort,wrong,independent:true,released:(world==='delayed'?115:65)+id});
 }
 // A highly misleading post-cutoff label is emitted but not available.
 history.push({id:99,cohort:0,wrong:true,independent:true,released:160});
 for(let scope=0;scope<96;scope++){
  const value=1+Math.floor(current()*4093),wrong=value+4096;
  const cohort=Number(current()<.5),shared=current()<.6,common=current();
  const isExpired=avail()<.27,isUnreachable=avail()<.12;
  const lease={observed:16,expires:partial&&isExpired?100:200};
  leases.set(scope,lease);truth.set(scope,value);
  if(!partial||!isUnreachable)available.push([scope,value,lease.observed,lease.expires]);
  const rate=world==='null'?0:world==='dissent'&&!shared?.54:(cohort!==Number(world==='reversed')?.75:.15);
  for(let k=0;k<4;k++){
   const independent=current(),confidence=.50+current()*.49,r=current();
   rows.push({scope,id:scope*5+k,at:85,lineage:shared?0:k,cohort,
    claim:(shared?common:independent)<rate?wrong:value,rival:r<.32?null:r<.66?wrong:value,confidence});
  }
  rows.push({scope,id:scope*5+4,at:101,lineage:99,cohort,claim:value,rival:value,confidence:1});
 }
 return {rows,leases,truth,available,history};
}

function replay(f,a,method,k,seed){
 if(!k)return blank;
 const groups=groupsFor(f.rows,f.leases,cutoff);
 const ordered=method==='risk'||method==='expected'?selectRisk(groups,method,f.history,cutoff,k,seed):choose(groups,method,k,seed);
 const found=a.batch(ordered.map(g=>g.scope),cutoff);
 const out={lookups:ordered.length,absent:0,refuted:0,corrected:0,emitted:[]};
 for(const g of ordered){
  const value=found.get(g.scope);
  if(value===undefined){out.absent++;continue;}
  const refuted=g.byLineage.size-(g.mass.get(value)??0);
  assert(refuted>=g.bound);
  out.refuted+=Number(refuted>0);
  if(refuted&&g.rivals.has(value)){out.corrected++;out.emitted.push([g.scope,value]);}
 }
 return out;
}

function study(f,seed,w){
 const a=authority(f.available);
 try{
  const measurements=methods.flatMap(method=>prefixes.map(k=>({method,k,ns:[]})));
  let sink=0;
  for(let cycle=-2;cycle<5;cycle++)for(let j=0;j<measurements.length;j++){
   const r=measurements[(j*7+(cycle+2)*11)%measurements.length],start=process.hrtime.bigint();
   for(let i=0;i<8;i++)sink+=replay(f,a,r.method,r.k,seed*31+i).lookups;
   if(cycle>=0)r.ns.push(Number(process.hrtime.bigint()-start)/8);
  }
  assert(sink>0);
  for(const r of measurements)r.median=r.ns.toSorted((a,b)=>a-b)[2];
  const budget=measurements.find(r=>r.method==='uncertainty'&&r.k===16).median;
  function screen(timed){
   return Object.fromEntries(methods.map(method=>{
    const r=measurements.filter(x=>x.method===method&&(timed?x.median<=budget:x.k===16)).at(-1);
    const k=r?.k??0;
    const obs=Array.from({length:method==='random'||method==='risk'||method==='expected'?16:1},(_,i)=>{
     const {emitted,...metrics}=replay(f,a,method,k,seed*101+i);
     const wrong=emitted.filter(([id,v])=>!eligible(f.leases.get(id),cutoff)||f.truth.get(id)!==v||a.point(id,cutoff)!==v).length;
     assert.equal(emitted.length,new Set(emitted.map(x=>x[0])).size);
     assert.equal(wrong,0);
     if(w==='null')assert.equal(metrics.refuted,0);
     return {...metrics,wrong};
    });
    return [method,{k,ns:r?.median??null,...Object.fromEntries(Object.keys(obs[0]).map(key=>[key,mean(obs.map(x=>x[key]))]))}];
   }));
  }
  const fixed=screen(false),timed=screen(true);
  const wins=['refuted','corrected'].every(k=>timed.expected[k]>Math.max(timed.random[k],timed.uncertainty[k]));
  return {budget,fixed,timed,wins,retain:timed.expected.corrected>=.95*timed.minimax.corrected};
 }finally{a.close();}
}

const cells=[];
for(const partial of [false,true])for(const world of worlds)for(const seed of seeds){
 cells.push({partial,world,seed,...study(fixture(seed,world,partial),seed,world)});
}
const aggregate=[];
for(const partial of [false,true])for(const world of worlds){
 const rows=cells.filter(r=>r.world===world&&r.partial===partial), wins=rows.filter(r=>r.wins).length,retain=rows.filter(r=>r.retain).length;
 aggregate.push({partial,world,wins,retain,pass:(world==='null'||wins>=6)&&(world!=='dissent'||retain===8)});
}
console.log(JSON.stringify({cells,aggregate},null,2));
