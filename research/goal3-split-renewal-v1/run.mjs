import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {timingTape} from '../goal3-split-timing-value-v1/timing.mjs';
import {children,scorer} from '../goal3-split-expiry-v1/expiry.mjs';
import {schedule,evaluate,choices} from './renewal.mjs';

const n=256,counts=[12,24],policies=['incumbent','fundedPrefix'];
const worlds=['up-early','up-late','down-early','down-late'],modes=['persistent','converge','reverse','recur'];
const cells=[],seen=new Set();
for(const kind of ['legacy','jittered'])for(const release of ['ordinary','blocked','nonreturn'])for(const world of worlds){
 const rows=[];
 for(let i=0;i<n;i++){
  const seed=createHash('sha256').update('goal3-split-renewal/v1/'+[kind,release,world,i].join('/')).digest().readUInt32LE()||1;
  assert(!seen.has(seed));seen.add(seed);
  const tape=timingTape(seed,kind,world,release,'normal');
  const scored=Object.fromEntries(modes.map(mode=>[mode,scorer(seed,kind,world,tape,mode)]));
  const row={seed};
  for(const policy of policies){
   const r=children(tape,policy);
   assert.equal(r.cost,256);
   row[policy]=Object.fromEntries(modes.map(mode=>[mode,Object.fromEntries(counts.map(count=>{
    const blocks=schedule(seed,scored[mode],r,count);
    const eligible=blocks.filter(b=>b.positive).length;
    const negative=blocks.length-eligible;
    const qualified=blocks.filter(b=>b.positive&&b.verified).length;
    const falseGrant=blocks.filter(b=>!b.positive&&b.verified).length;
    return [count,{eligible,negative,qualified,falseGrant,
     fixedQualified:blocks.filter(b=>b.positive&&b.fixedSign).length,
     fixedFalse:blocks.filter(b=>!b.positive&&b.fixedSign).length,units:4*count*blocks.length,
     scores:evaluate(scored[mode],r,blocks)}];
   }))]));
  }
  rows.push(row);
 }
 const summary=Object.fromEntries(policies.map(policy=>[policy,Object.fromEntries(modes.map(mode=>[mode,
  Object.fromEntries(counts.map(count=>{
   const arms=rows.map(r=>r[policy][mode][count]),sum=k=>arms.reduce((acc,r)=>acc+r[k],0);
   return [count,{eligible:sum('eligible'),negative:sum('negative'),qualified:sum('qualified'),
    falseGrant:sum('falseGrant'),fixedQualified:sum('fixedQualified'),fixedFalse:sum('fixedFalse'),units:sum('units'),
    scores:Object.fromEntries(choices.map(k=>[k,arms.reduce((acc,r)=>acc+r.scores[k],0)/n]))}];
  }))
 ]))]));
 cells.push({kind,release,world,n,summary,rows});
}
console.log(JSON.stringify({cells}));
