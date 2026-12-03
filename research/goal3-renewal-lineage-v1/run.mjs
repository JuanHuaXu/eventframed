import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {drawLineages,qualify} from './lineage.mjs';
const cells=[],n=4096,seen=new Set();
let collisions=0;
for(const size of [1,2,4,8])for(const noise of ['exact-copy','fresh-flips'])for(const delta of [0,.12,.25]){
 const outcomes={};
 for(let i=0;i<n;i++){
  let seed,salt=0;
  do{
   seed=createHash('sha256').update('goal3-renewal-lineage/v1/'+[size,noise,delta,i,salt].join('/')).digest().readUInt32LE()||1;
   if(seen.has(seed)){salt++;collisions++;}
   else break;
  }while(true);
  seen.add(seed);
  const rows=drawLineages(seed,size,noise,delta),result=qualify(rows,size);
  assert.equal(rows.length,24);
  for(const [a,r] of Object.entries(result)){
   const s=outcomes[a]??={grants:0,restricted:0};
   s.grants+=Number(Boolean(r));
   s.restricted+=r?r.release:72;
  }
 }
 for(const a of Object.values(outcomes))a.restricted/=n;
 cells.push({size,roots:24/size,noise,delta,n,units:96,outcomes});
}
assert.equal(seen.size,cells.length*n);
console.log(JSON.stringify({collisions,cells},null,2));
