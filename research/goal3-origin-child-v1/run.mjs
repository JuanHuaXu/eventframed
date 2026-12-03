import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {independentTape,releases} from '../goal3-funded-independent-v1/run.mjs';
import {worlds} from '../goal3-targeted-verifier-v1/gate.mjs';
import {armNames,childForecasts} from './children.mjs';

const cells=[],seen=new Set(),n=384;
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
function stat(xs){
 const value=mean(xs),w=1.96*Math.sqrt(mean(xs.map(x=>(x-value)**2))/(xs.length-1));
 return {value,ci95:[value-w,value+w]};
}
const policies=['incumbent','fundedPrefix'];
for(const kind of ['legacy','jittered'])for(const release of releases)for(const world of worlds){
 const rows=Array.from({length:n},(_,i)=>{
  const seed=createHash('sha256').update('goal3-origin-child/v1/'+[kind,release,world,i].join('/')).digest().readUInt32LE()||1;
  assert(!seen.has(seed));seen.add(seed);
  const tape=independentTape(seed,kind,world,release);
  const row={seed,change:tape.change};
  for(let j=0;j<policies.length;j++){
   const policy=policies[(i+j)%policies.length],before=process.hrtime.bigint();
   const r=childForecasts(tape,policy);
   const ns=Number(process.hrtime.bigint()-before),scores=Object.fromEntries([...armNames,'pooled'].map(a=>[a,0]));
   assert.equal(r.cost,256);
   for(let t=tape.change;t<tape.ticks.length;t++){
    const [y1,y2]=tape.ticks[t].score,centre=mean(r.out.ordered[t]);
    for(const a of armNames){
     const [x,z]=r.out[a][t];
     scores[a]+=((x-y1)**2+(z-y2)**2)/2;
    }
    scores.pooled+=((centre-y1)**2+(centre-y2)**2)/2;
   }
   for(const a of Object.keys(scores))scores[a]/=tape.ticks.length-tape.change;
   row[policy]={ns,split:r.split,direction:r.direction,settled:r.settled,scores};
  }
  assert.equal(row.incumbent.settled,row.fundedPrefix.settled);
  return row;
 });
 const summary=Object.fromEntries(policies.map(policy=>[policy,{
  splitCount:rows.filter(r=>r[policy].split>=0).length,
  meanNS:mean(rows.map(r=>r[policy].ns)),
  arms:Object.fromEntries(armNames.map(a=>[a,{
   gain:stat(rows.map(r=>r[policy].scores.pooled-r[policy].scores[a])),
   versusOrdered:stat(rows.map(r=>r[policy].scores.ordered-r[policy].scores[a])),
  }])),
 }]));
 cells.push({kind,release,world,summary,rows});
}
console.log(JSON.stringify({cells}));
