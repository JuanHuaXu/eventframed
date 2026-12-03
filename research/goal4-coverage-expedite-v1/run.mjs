import assert from 'node:assert/strict';
import {fixture,routes} from '../goal4-cap-transfer-v1/fixtures.mjs';
import {replay} from '../goal4-context-interaction-v1/interact.mjs';
import {accelerate,reservationMask} from '../goal4-expedited-receipts-v1/routes.mjs';
import {designMask,auditMask} from './design.mjs';

const families=['abrupt','gated','gradual','weak-abrupt'], kinds=['independent','persistent'];
const worlds=['main-triple','triple-main','stable-main','noise'];
const methods=['late','uniform','stop-random','coverage'];
const arms=['pair','scout','fixedCap','tripleQuad'];
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;

function plan(data,seed,method,late){
  if(method==='late')return {schedule:late,attempts:0,accelerated:0,occupied:0,chosenSlotTotal:0,planningNS:0,bytes:0};
  const start=process.hrtime.bigint(),features=i=>data[i].features;
  const pick=method==='uniform'?{mask:reservationMask(data.length,seed)}:designMask(data.length,features,seed,method);
  const planningNS=Number(process.hrtime.bigint()-start);
  const diagnostics=auditMask(pick.mask,features);
  if(pick.occupied!==undefined)assert.equal(pick.occupied,diagnostics.occupied);
  return {...diagnostics,...accelerate(late,pick.mask),planningNS,bytes:pick.bytes??pick.mask.byteLength};
}

function measure(data,schedule,change,arm){
  const start=process.hrtime.bigint(),state=replay(data,schedule,arm);
  const ns=Number(process.hrtime.bigint()-start);
  let early=0,late=0;
  for(let t=change;t<data.length;t++){
    const err=(data[t].y-state.forecasts[t])**2;
    if(t<change+96)early+=err;else late+=err;
  }
  return {early:early/96,late:late/(data.length-change-96),ns,labels:state.labels,bytes:state.bytes};
}

for(let i=0;i<24;i++){
  const seed=i+380033,{data,change}=fixture(seed,'persistent','main-triple','gated'),s=routes(data,seed).late;
  for(const method of methods){const p=plan(data,seed,method,s);for(const arm of arms)measure(data,p.schedule,change,arm);}
}
const cells=[];
for(const family of families)for(const kind of kinds)for(const world of worlds){
  const block=cells.length/methods.length,buckets=Object.fromEntries(methods.map(m=>[m,[]]));
  for(let i=0;i<64;i++){
    const seed=Math.imul(234934177+2087*block+i,0x9e3779b9)>>>0;
    const {data,change}=fixture(seed,kind,world,family),{late}=routes(data,seed);
    const ids=s=>s.flat().toSorted((a,b)=>a-b);
    const retained=ids(late);
    for(let j=0;j<methods.length;j++){
      const m=methods[(i+j)%methods.length],{schedule,...d}=plan(data,seed,m,late);
      assert.deepEqual(ids(schedule),retained);
      if(m!=='late')assert.equal(d.attempts,15);
      const row={seed,...d,earlyReceipts:schedule.slice(change,change+96).flat().filter(i=>i>=change).length};
      for(let l=0;l<arms.length;l++){
        const a=arms[(i+l)%arms.length];
        row[a]=measure(data,schedule,change,a);
      }
      assert(arms.every(a=>row[a].labels===retained.length));
      buckets[m].push(row);
    }
  }
  for(const [method,rows]of Object.entries(buckets)){
    const summary=Object.fromEntries(arms.map(a=>[a,{
      early:mean(rows.map(x=>x[a].early)),
      late:mean(rows.map(x=>x[a].late)),
      timeRatio:rows.map(x=>(x[a].ns+x.planningNS)/x.pair.ns).sort((a,b)=>a-b)[31],
      bytes:Math.max(...rows.map(x=>x[a].bytes+x.bytes)),
    }]));
    cells.push({family,kind,world,method,summary,rows});
  }
}
console.log(JSON.stringify({cells}));
