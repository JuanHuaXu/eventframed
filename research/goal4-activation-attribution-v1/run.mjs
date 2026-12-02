import assert from 'node:assert/strict';
import {input} from '../goal4-triple-scout-v1/run.mjs';
import {schedules} from '../goal4-parity-audit-factorial-v1/run.mjs';
import {replay,trueMaskIndex} from './trace.mjs';

const arms=['pair','scout','balancedGuard','supportGuard'],n=128;
const kinds=['independent','persistent'],worlds=['main-triple','triple-main','main-pair','stable-main','noise'];
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const mid=xs=>xs.toSorted((a,b)=>a-b)[(xs.length-1)>>1];
const cells=[];
for(let i=0;i<64;i++){
 const {data}=input(1717701+i,kinds[i%2],worlds[i%5]),s=schedules(data,1717701+i,Boolean(i%3)).routes[0];
 for(const arm of arms)replay(data,s,arm);
}
let index=0;
for(const kind of kinds)for(const world of worlds)for(const selective of [false,true]){
 const rows=Array.from({length:n},(_,i)=>{
  const seed=Math.imul(17676521+1009*index+i,0x9e3779b9)>>>0;
  const {data,change}=input(seed,kind,world),s=schedules(data,seed,selective).routes[0];
  const out={seed};
  const loss=(predict,from,to)=>mean(Array.from({length:to-from},(_,i)=>(data[from+i].y-predict(from+i))**2));
  for(let j=0;j<arms.length;j++){
   const arm=arms[(seed+j)%arms.length],start=process.hrtime.bigint(),r=replay(data,s,arm);
   const ns=Number(process.hrtime.bigint()-start);
   out[arm]={early:loss(t=>r.forecasts[t],change,change+96),late:loss(t=>r.forecasts[t],change+96,data.length),ns,bytes:r.bytes,labels:r.labels};
  }
  assert.equal(new Set(arms.map(a=>out[a].labels)).size,1);
  if(world==='main-triple'){
   for(const arm of ['balancedGuard','supportGuard']){
    const d=replay(data,s,arm,data.length,true,trueMaskIndex(seed));
    const early=d.diagnostic.slice(change,change+96), cc=out[arm];
    assert.equal(cc.early,loss(t=>d.forecasts[t],change,change+96));
    cc.ready=early.filter(p=>p.ready).length;
    cc.target=early.filter(p=>p.active).length;
    cc.veto=early.filter(p=>p.proposed&&p.veto).length;
    cc.open=early.filter(p=>p.proposed&&!p.veto).length;
    cc.proposedLoss=loss(t=>d.traceProposals[t],change,change+96);
    cc.oracleLoss=loss(t=>d.diagnostic[t].oracle,change,change+96);
   }
   out.postChangeReceipts=s.slice(change,change+96).flat().filter(t=>t>=change).length;
  }
  return out;
 });
 const summary=Object.fromEntries(arms.map(a=>[a,{
  ...Object.fromEntries(Object.keys(rows[0][a]).filter(k=>!['ns','bytes'].includes(k)).map(k=>[k,mean(rows.map(r=>r[a][k]))])),
  timeRatio:mid(rows.map(r=>r[a].ns/r.pair.ns)),bytes:Math.max(...rows.map(r=>r[a].bytes)),
 }]));
 cells.push({kind,world,selective,summary,rows});
 index++;
}
const forward=cells.filter(c=>c.world==='main-triple'),other=cells.filter(c=>c.world!=='main-triple');
function gates(a){
 return {
  recovery:forward.every(({summary:s})=>s.pair.early-s[a].early>=.003&&s.pair.late-s[a].late>=.005),
  retention:forward.every(({summary:s})=>s.pair.late-s[a].late>=.5*(s.pair.late-s.scout.late)),
  harm:other.every(({summary:s})=>s[a].early-s.pair.early<=.005&&s[a].late-s.pair.late<=.005),
  cost:cells.every(({summary:s})=>s[a].timeRatio<=4&&s[a].bytes<=16384),
 };
}
console.log(JSON.stringify({cells,gates:{balancedGuard:gates('balancedGuard'),supportGuard:gates('supportGuard')}}));
