import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {timingTape} from '../goal3-split-timing-value-v1/timing.mjs';
import {children,gain,scorer,rules,futureWorlds,secondShift} from './expiry.mjs';
const cells=[],seen=new Set(),n=256,mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
for(const kind of ['legacy','jittered'])for(const release of ['ordinary','blocked','nonreturn'])for(const world of ['up-early','up-late','down-early','down-late']){
 const rows=[];
 for(let i=0;i<n;i++){
  const seed=createHash('sha256').update('goal3-split-expiry/v1/'+[kind,release,world,i].join('/')).digest().readUInt32LE()||1;
  assert(!seen.has(seed));seen.add(seed);
  const tape=timingTape(seed,kind,world,release,'normal'),row={seed};
  for(const policy of ['incumbent','fundedPrefix']){
   const r=children(tape,policy);
   assert.equal(r.cost,256);
   const outcomes={};
   for(const mode of futureWorlds){
    const s=scorer(seed,kind,world,tape,mode);
    const second=secondShift(mode);
    outcomes[mode]=Object.fromEntries(rules.map(a=>{
     let expected=0,real=0,after=0,afterReal=0,recurrence=0,recurrenceReal=0;
     for(let t=tape.change;t<512;t++){
      const q=r.frames[t][a],b=r.frames[t].pooled,p=s[t].p,y=s[t].y;
      const e=gain(q,b,p),g=gain(q,b,y);
      expected+=e;real+=g;
      if(t>=second){after+=e;afterReal+=g;}
      if(t>=416){recurrence+=e;recurrenceReal+=g;}
     }
     return [a,{expected:expected/(512-tape.change),real:real/(512-tape.change),
      after:after/(512-second),afterReal:afterReal/(512-second),recurrence:recurrence/96,recurrenceReal:recurrenceReal/96}];
    }));
   }
   row[policy]={split:r.split,direction:r.direction,outcomes};
  }
  rows.push(row);
 }
 const summary=Object.fromEntries(['incumbent','fundedPrefix'].map(policy=>[policy,
  Object.fromEntries(futureWorlds.map(mode=>[mode,
   Object.fromEntries(rules.map(a=>{
    const xs=rows.map(r=>r[policy].outcomes[mode][a]);
    return [a,Object.fromEntries(Object.keys(xs[0]).map(k=>[k,mean(xs.map(r=>r[k]))]))];
   }))
  ]))
 ]));
 cells.push({kind,release,world,n,summary,rows});
}
console.log(JSON.stringify({cells}));
