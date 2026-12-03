import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {releases,replay} from '../goal3-funded-independent-v1/run.mjs';
import {worlds} from '../goal3-targeted-verifier-v1/gate.mjs';
import {timingTape,routes} from './timing.mjs';

const n=384,mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length,policies=['incumbent','fundedPrefix'];
const cells=[],seeds=new Set();
for(const kind of ['legacy','jittered'])for(const release of releases)for(const world of worlds){
 const direction=world.startsWith('up-')?1:world.startsWith('down-')?-1:0;
 const rows=[];
 for(let i=0;i<n;i++){
  const seed=createHash('sha256').update('goal3-split-timing-value/v1/'+[kind,release,world,i].join('/')).digest().readUInt32LE()||1;
  assert(!seeds.has(seed));seeds.add(seed);
  const arms={};
  for(let j=0;j<routes.length;j++){
   const route=routes[(i+j)%routes.length],tape=timingTape(seed,kind,world,release,route);
   const row={change:tape.change,attempts:tape.attempts,expedited:tape.expedited};
   for(const policy of policies){
    const baseline=replay(tape,policy,256,false),ext=replay(tape,policy,512,false);
    assert.equal(ext.cost,256);assert.equal(ext.cost,baseline.cost);
    const gain=baseline.pooled-baseline.post,total=ext.pooled-ext.post;
    const late=(total*(512-tape.change)-gain*(256-tape.change))/256;
    row[policy]={firstSplit:baseline.split,split:ext.split,direction:ext.direction,gain,total,late,settled:ext.settled};
   }
   arms[route]=row;
  }
  for(const policy of policies)assert.equal(new Set(routes.map(r=>arms[r][policy].settled)).size,1);
  rows.push({seed,arms});
 }
 const summary=Object.fromEntries(routes.map(route=>{
  const series=rows.map(r=>r.arms[route]);
  return [route,{attempts:mean(series.map(r=>r.attempts)),expedited:mean(series.map(r=>r.expedited)),
   policies:Object.fromEntries(policies.map(p=>[p,{
    ...Object.fromEntries(['gain','total','late'].map(k=>[k,mean(series.map(r=>r[p][k]))])),
    first:series.filter(r=>r[p].firstSplit>=r.change&&r[p].direction===direction).length,
    all:series.filter(r=>r[p].split>=r.change&&r[p].direction===direction).length,
    alerts:series.filter(r=>r[p].split!==-1).length,
    delay:mean(series.map(r=>{
     // Restricted delay counts missing or wrong direction as no correct call.
     const {change}=r;
     return (r[p].split>=change&&r[p].direction===direction?r[p].split:512)-change;
    })),
   }]))
  }];
 }));
 cells.push({kind,release,world,direction,rows,summary});
}
console.log(JSON.stringify({cells}));
