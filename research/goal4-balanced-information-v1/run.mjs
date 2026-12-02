import assert from 'node:assert/strict';
import {schedules} from '../goal4-parity-audit-factorial-v1/run.mjs';
import {input} from '../goal4-triple-scout-v1/run.mjs';
import {replay} from './balance.mjs';

const arms=['pair','scout','contrast','contrastGuard','balanced','balancedGuard'];
const kinds=['independent','persistent'];
const worlds=['main-triple','triple-main','main-pair','stable-main','noise'];
const n=128, mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const median=xs=>xs.toSorted((a,b)=>a-b)[(xs.length-1)>>1];
const paired=xs=>{
  const gain=mean(xs),half=1.96*Math.sqrt(mean(xs.map(x=>(x-gain)**2))/(xs.length-1));
  return {gain,ci:[gain-half,gain+half]};
};
function run(seed,kind,world,selective){
  const {data,change}=input(seed,kind,world), receipts=schedules(data,seed,selective).routes[0];
  const result={seed};
  for(let j=0;j<arms.length;j++){
    const arm=arms[(seed+j)%arms.length],start=process.hrtime.bigint(), r=replay(data,receipts,arm);
    const ns=Number(process.hrtime.bigint()-start);
    assert(r.forecasts.every(p=>Number.isFinite(p)&&p>=0&&p<=1));
    const score=(from,to)=>mean(Array.from({length:to-from},(_,i)=>(data[from+i].y-r.forecasts[from+i])**2));
    result[arm]={first32:score(change,change+32),first64:score(change,change+64),
      early:score(change,change+96),late:score(change+96,data.length),
      bytes:r.bytes,labels:r.labels,ticks:r.ticks,ns};
  }
  assert.equal(new Set(arms.map(a=>result[a].labels)).size,1);
  return result;
}
for(let i=0;i<64;i++)run(876531+i,kinds[i%2],worlds[i%5],Boolean(i%3));
const cells=[];
let cell=0;
for(const kind of kinds)for(const world of worlds)for(const selective of [false,true]){
  const rows=Array.from({length:n},(_,i)=>run(Math.imul(703812009+cell*1009+i,0x9e3779b9)>>>0,kind,world,selective));
  const summary=Object.fromEntries(arms.map(a=>[a,{
    ...Object.fromEntries(['first32','first64','early','late'].map(k=>[k,mean(rows.map(r=>r[a][k]))])),
    earlyVsCentered:paired(rows.map(r=>r[a.endsWith('Guard')?'contrastGuard':'contrast'].early-r[a].early)),
    bytes:Math.max(...rows.map(r=>r[a].bytes)), timeRatio:median(rows.map(r=>r[a].ns/r.pair.ns)),
  }]));
  cells.push({kind,world,selective,n,summary,rows});
  cell++;
}
const good=cells.filter(c=>c.world==='main-triple'), other=cells.filter(c=>c.world!=='main-triple');
const gates=Object.fromEntries(arms.slice(1).map(a=>[a,{
  recovery:good.every(({summary:s})=>s.pair.early-s[a].early>=.003&&s.pair.late-s[a].late>=.005),
  retention:good.every(({summary:s})=>s.pair.late-s[a].late>=.5*(s.pair.late-s.scout.late)),
  harm:other.every(({summary:s})=>s[a].early-s.pair.early<=.005&&s[a].late-s.pair.late<=.005),
  cost:cells.every(({summary:s})=>s[a].timeRatio<=4&&s[a].bytes<=16384),
}]));
console.log(JSON.stringify({gates,cells}));
