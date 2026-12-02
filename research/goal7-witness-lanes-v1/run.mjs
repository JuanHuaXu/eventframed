import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { eligible, replay, rng } from './lanes.mjs';

const seeds=[5711,5737,5749,5779,5801,5821,5851,5879];
const worlds=['mixed','hidden','dissent','reversed','null'];
const methods=['random','uncertainty','minimax','lanes'];
const prefixes=[4,8,12,16,20,24];
const cutoff=100;

function fixture(seed,world,partial) {
  const latent=rng(seed), coverage=rng(seed*31+53), challenger=rng(seed*43+17);
  const rows=[],leases=new Map(),truth=new Map(),available=[];
  for(let scope=0;scope<96;scope++){
    const value=1+Math.floor(latent()*4093),wrong=value+4096;
    const shared=latent()<.5,common=latent(), lines=shared?1:4;
    const expired=coverage()<.27, failed=coverage()<.12;
    truth.set(scope,value);
    const lease={observed:10,expires:partial&&expired?cutoff:200};
    leases.set(scope,lease);
    if(!partial||!failed) available.push([scope,value,lease.observed,lease.expires]);
    for(let j=0;j<4;j++){
      const independent=latent(), confidence=.5+latent()*.49;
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
  return {rows,leases,truth,available,cutoff};
}

const mid=xs=>xs.toSorted((a,b)=>a-b)[Math.floor(xs.length/2)];
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
function study(f,seed) {
  const db=new DatabaseSync(':memory:');
  db.exec('CREATE TABLE authority (scope INTEGER PRIMARY KEY, value INTEGER NOT NULL, observed INTEGER NOT NULL, expires INTEGER NOT NULL)');
  const insert=db.prepare('INSERT INTO authority VALUES(?,?,?,?)');
  for(const args of f.available)insert.run(...args);
  const stmt=db.prepare('SELECT value FROM authority WHERE scope=? AND observed<=? AND expires>?');
  const read=(scope,at)=>stmt.get(scope,at,at)?.value??null;
  try{
    const runs=methods.flatMap(method=>prefixes.map(k=>({method,k,times:[]})));
    let check=0;
    for(let pass=-2;pass<7;pass++)for(let j=0;j<runs.length;j++){
      const i=(j*5+(pass+2)*7)%runs.length,c=runs[i];
      const start=process.hrtime.bigint();
      for(let r=0;r<6;r++)check+=replay(f,c.method,c.k,seed*31+r,read).lookups;
      if(pass>=0)c.times.push(Number(process.hrtime.bigint()-start)/6);
    }
    assert(check>0);
    for(const r of runs)r.ns=mid(r.times);
    const budget=runs.find(r=>r.method==='uncertainty'&&r.k===16).ns;
    const measure=(common)=>Object.fromEntries(methods.map(method=>{
      const row=runs.filter(c=>c.method===method&&(common?c.ns<=budget:c.k===16)).at(-1);
      const k=row?.k??0;
      const rows=Array.from({length:method==='random'||method==='lanes'?12:1},(_,i)=>{
        if(!k)return {lookups:0,absent:0,refutations:0,refutedScopes:0,corrected:0,wrong:0};
        const {emitted,...counts}=replay(f,method,k,seed*101+i,read);
        const wrong=emitted.filter(([s,v])=>v!==f.truth.get(s)||!eligible(f.leases.get(s),cutoff)||read(s,cutoff)!==v).length;
        assert.equal(new Set(emitted.map(x=>x[0])).size,emitted.length);
        return {...counts,wrong};
      });
      return [method,{k,ns:row?.ns??null,...Object.fromEntries(Object.keys(rows[0]).map(key=>[key,mean(rows.map(r=>r[key]))]))}];
    }));
    const fixed=measure(false),timed=measure(true),c=timed.lanes;
    const beat=['refutations','corrected'].every(key=>c[key]>Math.max(timed.uncertainty[key],timed.random[key]));
    return {budget,fixed,timed,beat,retain:c.corrected>=.95*timed.minimax.corrected};
  }finally{db.close();}
}

const cells=[];
for(const partial of [false,true])for(const world of worlds)for(const seed of seeds){
  cells.push({partial,world,seed,...study(fixture(seed,world,partial),seed)});
}
const aggregate=[];
for(const partial of [false,true])for(const world of worlds){
  const set=cells.filter(x=>x.partial===partial&&x.world===world);
  const safe=set.every(x=>[x.fixed,x.timed].every(score=>methods.every(m=>
    score[m].wrong===0&&(world!=='null'||score[m].refutations===0))));
  const wins=set.filter(c=>c.beat).length;
  const retain=set.filter(c=>c.retain).length;
  aggregate.push({partial,world,safe,wins,retain,pass:safe&&(world==='null'||wins>=6)&&(world!=='dissent'||retain===8)});
}
console.log(JSON.stringify({cells,aggregate},null,2));
