import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
assert.equal(rows.length,32);
const median=xs=>{const a=xs.toSorted((x,y)=>x-y),i=a.length>>1;return (a[i]+a[i-1])/2};
const pairs=[];
for(const rate of [9000,12000])for(let pair=0;pair<4;pair++){
 const set=rows.filter(r=>r.Rate===rate&&r.Pair===pair);
 assert.equal(set.length,4);
 const find=(m,a)=>set.find(r=>r.Recorder===m&&r.Arm===a);
 const db=find('digest','block'),dh=find('digest','hybrid'),rb=find('raw','block'),rh=find('raw','hybrid');
 assert(db&&dh&&rb&&rh);
 for(const r of set){
  assert.equal(r.Calls,800);
  assert.equal(r.SparseTimely+r.BroadTimely+r.Late+r.Cancelled+r.Refused,800);
  assert.equal(r.Built+r.Replaced,6);
  assert(r.FinalGen===6&&r.Remaining===0&&r.PeakTables<=2&&r.MaxIndexes<=3);
  assert(r.Charge<=262144&&r.PeakBytes>0&&r.BuildPeakBytes>0&&r.OtherPeakBytes>0);
  assert.equal(r.PeakBytes,Math.max(r.BuildPeakBytes,r.OtherPeakBytes));
 }
 assert.equal(db.BodiesAtDrain+dh.BodiesAtDrain,0);
 assert(rb.BodiesAtDrain>0&&rh.BodiesAtDrain>0);
 const compare=(a,b)=>{
  const gain=(b.BroadTimely-a.BroadTimely)/533,peak=b.PeakBytes/a.PeakBytes;
  return {gain,peak,guard:b.SparseTimely>=a.SparseTimely&&gain>=-.01&&peak<=1.1&&
   b.P99US<=1.1*a.P99US&&Math.max(a.FinalAgeUS,b.FinalAgeUS)<=250000};
 };
 pairs.push({rate,pair,db,dh,rb,rh,digest:compare(db,dh),raw:compare(rb,rh),
  blockRetentionRatio:db.PeakBytes/rb.PeakBytes,hybridRetentionRatio:dh.PeakBytes/rh.PeakBytes});
}
const retention=[9000,12000].map(rate=>{
 const p=pairs.filter(x=>x.rate===rate);
 return {rate,block:median(p.map(x=>x.blockRetentionRatio)),hybrid:median(p.map(x=>x.hybridRetentionRatio))};
});
console.log(JSON.stringify({pairs,retention,retentionPass:retention.every(r=>r.block<=.95&&r.hybrid<=.95),
 digestPass:pairs.every(x=>x.digest.guard)&&pairs.filter(x=>x.rate===12000&&x.digest.gain>=.05).length>=3},null,2));
