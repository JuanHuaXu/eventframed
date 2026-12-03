import assert from 'node:assert/strict';
import {offers,acquire,prices} from './acquire.mjs';
const cells=[],n=2048,arms=Object.keys(prices);
for(const frequency of [1,.5,.25])for(const coverage of [1,.75,.5])for(const delta of [0,.12,.25]){
 const summary=Object.fromEntries(arms.map(a=>[a,{spend:0,purchases:0,roots:0,lookups:0,grants:0,delay:0,ns:0}]));
 for(let i=0;i<n;i++){
  const seed=Math.imul(83213951+cells.length*n+i,0x9e3779b9)>>>0;
  const stream=offers(seed,frequency,coverage,delta);
  for(let j=0;j<arms.length;j++){
   const a=arms[(i+j)%arms.length],s=summary[a],before=process.hrtime.bigint(),r=acquire(stream,a);
   s.ns+=Number(process.hrtime.bigint()-before);
   assert(r.spend<=96&&r.roots<=r.purchases);
   for(const k of ['spend','purchases','roots','lookups'])s[k]+=r[k];
   s.grants+=Number(Boolean(r.crossing));
   s.delay+=r.crossing?r.crossing.release:99;
  }
 }
 for(const a of Object.values(summary))for(const k of ['spend','purchases','roots','lookups','delay','ns'])a[k]/=n;
 cells.push({frequency,coverage,delta,n,summary});
}
console.log(JSON.stringify({cells},null,2));
