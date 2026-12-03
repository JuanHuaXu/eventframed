import assert from 'node:assert/strict';
import {fixture,routes} from './fixtures.mjs';
import {replay} from '../goal4-incumbent-shrink-v1/shrink.mjs';
import {replay as balanced} from '../goal4-balanced-information-v1/balance.mjs';

const arms=['pair','scout','balancedGuard','rankGuard','fixedCap'];
const run=(data,s,a)=>(a==='balancedGuard'?balanced:replay)(data,s,a);
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const median=xs=>xs.toSorted((a,b)=>a-b)[(xs.length-1)>>1];
const cells=[];
for(let i=0;i<64;i++){
 const seed=173377+i,{data}=fixture(seed,'persistent','main-triple','gated'),s=routes(data,seed).late;
 for(const a of arms)run(data,s,a);
}
for(const family of ['abrupt','gated','gradual','weak-abrupt'])for(const kind of ['independent','persistent'])for(const world of ['main-triple','triple-main','stable-main','noise']){
 const block=cells.length/3, buckets={ordinary:[],selected:[],late:[]};
 for(let i=0;i<64;i++){
  const seed=Math.imul(72197381+1249*block+i,0x9e3779b9)>>>0;
  const {data,change}=fixture(seed,kind,world,family),routesByName=routes(data,seed),order=Object.keys(buckets);
  for(let k=0;k<order.length;k++){
   const route=order[(k+i)%order.length],s=routesByName[route],row={seed};
   for(let j=0;j<arms.length;j++){
    const a=arms[(i+j)%arms.length],start=process.hrtime.bigint(),r=run(data,s,a);
    const ns=Number(process.hrtime.bigint()-start);
    let early=0,late=0;
    for(let t=change;t<data.length;t++){
     const loss=(data[t].y-r.forecasts[t])**2;
     if(t<change+96)early+=loss;else late+=loss;
    }
    row[a]={early:early/96,late:late/(data.length-change-96),labels:r.labels,bytes:r.bytes,ns};
   }
   assert.equal(new Set(arms.map(a=>row[a].labels)).size,1);
   row.earlyReceipts=s.slice(change,change+96).flat().filter(issue=>issue>=change).length;
   buckets[route].push(row);
  }
 }
 for(const [route,rows] of Object.entries(buckets)){
  const summary=Object.fromEntries(arms.map(a=>[a,{
   early:mean(rows.map(r=>r[a].early)),late:mean(rows.map(r=>r[a].late)),
   timeRatio:median(rows.map(r=>r[a].ns/r.pair.ns)),bytes:Math.max(...rows.map(r=>r[a].bytes)),
  }]));
  cells.push({family,kind,world,route,summary,rows});
 }
}
console.log(JSON.stringify({cells}));
