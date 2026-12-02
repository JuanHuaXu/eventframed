import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
assert.equal(rows.length,16);
const pairs=[];
for(const rate of [9000,12000])for(let pair=0;pair<4;pair++){
 const set=rows.filter(r=>r.Rate===rate&&r.Pair===pair);
 const [a,b]=['block','hybrid'].map(arm=>set.find(r=>r.Arm===arm));
 assert(set.length===2&&a&&b);
 for(const r of set){
  assert.equal(r.Calls,800);
  assert.equal(r.SparseTimely+r.BroadTimely+r.Late+r.Cancelled+r.Refused,800);
  assert.equal(r.Built+r.Replaced,6);
  assert(r.MaxIndexes<=3&&r.PeakTables<=2&&r.FinalGen===6&&r.Remaining===0);
  assert(r.PeakBytes>0&&r.P99US>0&&r.FinalAgeUS>=0);
  assert(r.PostSparseTimely<=107&&r.PostBroadTimely<=213);
 }
 assert.equal(a.Charge+a.Dense+a.PeakTables,0);
 assert(b.Dense>0&&b.Charge>0&&b.Charge<=262144);
 const broadGain=(b.BroadTimely-a.BroadTimely)/533;
 const peakRatio=b.PeakBytes/a.PeakBytes,p99Ratio=b.P99US/a.P99US;
 pairs.push({rate,pair,a,b,broadGain,peakRatio,p99Ratio,guard:b.SparseTimely>=a.SparseTimely&&
  broadGain>=-.01&&peakRatio<=1.1&&p99Ratio<=1.1&&Math.max(a.FinalAgeUS,b.FinalAgeUS)<=250000});
}
console.log(JSON.stringify({pairs,pass:pairs.every(x=>x.guard)&&pairs.filter(x=>x.rate===12000&&x.broadGain>=.05).length>=3},null,2));
