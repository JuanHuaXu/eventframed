import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
assert.equal(rows.length,24);
const pairs=[];
for(const rate of [9000,12000])for(let pair=0;pair<4;pair++){
 const set=rows.filter(r=>r.Rate===rate&&r.Pair===pair);
 const [base,lean,cadence]=['baseline','lean','cadence'].map(k=>set.find(r=>r.Builder===k));
 assert(set.length===3&&base&&lean&&cadence);
 for(const r of set){
  assert(r.Arm==='hybrid'&&r.Recorder==='digest'&&r.BodiesAtDrain===0&&r.Calls===800);
  assert.equal(r.SparseTimely+r.BroadTimely+r.Refused+r.Cancelled+r.Late,800);
  assert.equal(r.Built+r.Replaced,6);
  assert(r.FinalGen===6&&r.MaxIndexes<=3&&r.PeakTables<=2&&r.Remaining===0&&r.Charge<=262144);
  assert(r.MaxMutationAgeUS>=r.FinalAgeUS&&r.FinalAgeUS>0&&r.P99US>0&&r.PeakBytes>0&&r.BuildUS>0);
 }
 const wall=cadence.BuildUS/lean.BuildUS,p99=cadence.P99US/lean.P99US,peak=cadence.PeakBytes/lean.PeakBytes;
 const broad=(cadence.BroadTimely-lean.BroadTimely)/533,sparse=(cadence.SparseTimely-lean.SparseTimely)/267;
 pairs.push({rate,pair,base,lean,cadence,wall,p99,peak,broad,sparse,guard:p99<=1.1&&peak<=1.1&&broad>=-.01&&sparse>=-.01&&
  cadence.FinalAgeUS<=100000&&cadence.MaxMutationAgeUS<=120000});
}
const load=[9000,12000].map(rate=>{
 const w=pairs.filter(r=>r.rate===rate).map(r=>r.wall).sort((a,b)=>a-b);
 return {rate,wall:(w[1]+w[2])/2};
});
console.log(JSON.stringify({pairs,load,pass:load.every(r=>r.wall<=.95)&&pairs.every(r=>r.guard)},null,2));
