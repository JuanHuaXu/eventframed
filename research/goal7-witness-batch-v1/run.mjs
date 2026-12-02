import assert from 'node:assert/strict';
import {choose, eligible, groupsFor, rng} from '../goal7-witness-lanes-v1/lanes.mjs';
import {authority} from './transport.mjs';

const seeds=[5903,5923,5939,5953,5981,6007,6029,6043];
const worlds=['mixed','hidden','dissent','reversed','null'];
const methods=['random','uncertainty','minimax','lanes'];
const backends=['point','batch'], prefixes=[4,8,12,16,20,24], cutoff=100;

function fixture(seed,world,partial) {
  const latent=rng(seed),coverage=rng(seed*31+53),challenger=rng(seed*43+17);
  const rows=[],leases=new Map(),truth=new Map(),available=[];
  for(let scope=0;scope<96;scope++){
    const value=1+Math.floor(latent()*4093),wrong=value+4096;
    const shared=latent()<.5,common=latent(),lines=shared?1:4;
    const expired=coverage()<.27,failed=coverage()<.12;
    truth.set(scope,value);
    const lease={observed:10,expires:partial&&expired?cutoff:200};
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
      rows.push({scope,id:scope*5+j,at:75,lineage:j%lines,claim:error?wrong:value,rival,confidence});
    }
    rows.push({scope,id:scope*5+4,at:101,lineage:99,claim:value,rival:value,confidence:1});
  }
  return {rows,leases,truth,available};
}

function replay(f,a,backend,method,n,seed){
  const chosen=choose(groupsFor(f.rows,f.leases,cutoff),method,n,seed);
  let known;
  if(backend==='batch')known=a.batch(chosen.map(g=>g.scope),cutoff);
  else {
    known=new Map();
    for(const g of chosen){const v=a.point(g.scope,cutoff);if(v!==null)known.set(g.scope,v);}
  }
  const out={lookups:chosen.length,absent:0,refutations:0,refutedScopes:0,corrected:0,emitted:[]};
  for(const g of chosen){
    const v=known.get(g.scope);
    if(v===undefined){out.absent++;continue;}
    const refuted=g.byLineage.size-(g.mass.get(v)??0);
    assert(refuted>=g.bound);
    out.refutations+=refuted;
    out.refutedScopes+=Number(refuted>0);
    if(refuted>0&&g.rivals.has(v)){out.corrected++;out.emitted.push([g.scope,v]);}
  }
  return out;
}

const mid=xs=>xs.toSorted((a,b)=>a-b)[Math.floor(xs.length/2)];
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const blank={lookups:0,absent:0,refutations:0,refutedScopes:0,corrected:0,emitted:[]};
function study(f,seed){
  const a=authority(f.available);
  try{
    const samples=backends.flatMap(backend=>methods.flatMap(method=>prefixes.map(k=>({backend,method,k,times:[]}))));
    const check=(backend,method,k,s)=>k===0?blank:replay(f,a,backend,method,k,s);
    let sink=0;
    for(let pass=-2;pass<7;pass++)for(let j=0;j<samples.length;j++){
      const c=samples[(j*5+(pass+2)*7)%samples.length];
      const start=process.hrtime.bigint();
      for(let r=0;r<8;r++)sink+=replay(f,a,c.backend,c.method,c.k,seed*31+r).lookups;
      if(pass>=0)c.times.push(Number(process.hrtime.bigint()-start)/8);
    }
    assert(sink>0);
    for(const c of samples)c.ns=mid(c.times);
    const find=(backend,method,k)=>samples.find(c=>c.backend===backend&&c.method===method&&c.k===k);
    const pointBudget=find('point','uncertainty',16).ns,batchBudget=find('batch','uncertainty',16).ns;
    const parity = {cases:0};
    for(const m of methods)for(const k of prefixes)for(let r=0;r<12;r++){
      const s=seed*101+r;
      assert.deepEqual(check('point',m,k,s),check('batch',m,k,s));
      parity.cases++;
    }
    function evaluate(backend,budget=null){
      return Object.fromEntries(methods.map(method=>{
        const c=budget===null?find(backend,method,16):samples.filter(x=>x.backend===backend&&x.method===method&&x.ns<=budget).at(-1);
        const k=c?.k??0;
        const outcomes=Array.from({length:method==='random'||method==='lanes'?12:1},(_,i)=>{
          const {emitted,...counts}=check(backend,method,k,seed*101+i);
          assert.equal(new Set(emitted.map(x=>x[0])).size,emitted.length);
          const wrong=emitted.filter(([s,v])=>v!==f.truth.get(s)||!eligible(f.leases.get(s),cutoff)||a.point(s,cutoff)!==v).length;
          return {...counts,wrong};
        });
        return [method,{k,ns:c?.ns??null,...Object.fromEntries(Object.keys(outcomes[0]).map(key=>[key,mean(outcomes.map(x=>x[key]))]))}];
      }));
    }
    return {parity,pointBudget,batchBudget,fixedPoint:evaluate('point'),fixedBatch:evaluate('batch'),
      timedPoint:evaluate('point',pointBudget),timedBatch:evaluate('batch',batchBudget),sharedBatch:evaluate('batch',pointBudget)};
  } finally { a.close(); }
}

function gate(rows,field,world){
  let safe=true,wins=0,retain=0;
  for(const r of rows){
    const a=r[field], candidate=a.lanes;
    safe&&=methods.every(m=>a[m].wrong===0&&(world!=='null'||a[m].refutations===0));
    wins+=Number(['refutations','corrected'].every(k=>candidate[k]>Math.max(a.uncertainty[k],a.random[k])));
    retain+=Number(candidate.corrected>=.95*a.minimax.corrected);
  }
  return {safe,wins,retain,pass:safe&&(world==='null'||wins>=6)&&(world!=='dissent'||retain===8)};
}

const cells=[];
for(const partial of [false,true])for(const world of worlds)for(const seed of seeds){
  cells.push({partial,world,seed,...study(fixture(seed,world,partial),seed)});
}
const aggregate=[];
for(const partial of [false,true])for(const world of worlds){
  const rows=cells.filter(c=>c.partial===partial&&c.world===world);
  const cheaper=Object.fromEntries(methods.map(m=>[m,rows.filter(c=>c.fixedBatch[m].ns<=.9*c.fixedPoint[m].ns).length]));
  aggregate.push({partial,world,cheaper,pointGate:gate(rows,'timedPoint',world),
    batchGate:gate(rows,'timedBatch',world),sharedGate:gate(rows,'sharedBatch',world)});
}
console.log(JSON.stringify({cells,aggregate},null,2));
