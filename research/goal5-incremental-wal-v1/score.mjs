import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
assert.equal(rows.length,16);
const paired=[];
for(const rate of [9000,12000])for(let pair=0;pair<4;pair++){
 const set=rows.filter(r=>r.Rate===rate&&r.Pair===pair);
 const [a,b]=['memory','wal'].map(s=>set.find(r=>r.Source===s));
 assert(set.length===2&&a&&b);
 for(const r of set){
  assert(r.Arm==='hybrid'&&r.Recorder==='digest'&&r.Calls===800);
  assert.equal(r.Built+r.Replaced,6);
  assert.equal(r.SparseTimely+r.BroadTimely+r.Cancelled+r.Refused+r.Late,800);
  assert(r.FinalGen===6&&r.Remaining===0&&r.PeakTables<=2&&r.MaxIndexes<=3&&r.Charge<=262144);
  assert(r.AcceptMaxUS>0&&r.AcceptMaxUS<=r.AcceptTotalUS&&r.FinalAgeUS>0&&r.P99US>0&&r.PeakBytes>0);
 }
 assert.equal(a.Replayed,0);
 assert.equal(b.Replayed,6);
 paired.push({rate,pair,a,b,broad:(b.BroadTimely-a.BroadTimely)/533,
  sparse:(b.SparseTimely-a.SparseTimely)/267,p99:b.P99US/a.P99US,heap:b.PeakBytes/a.PeakBytes});
}
const summary=[9000,12000].map(rate=>{
 const p=paired.filter(r=>r.rate===rate);
 return {rate,
  maxAcceptUS:Math.max(...p.map(r=>r.b.AcceptMaxUS)),
  meanAcceptUS:p.reduce((s,r)=>s+r.b.AcceptTotalUS,0)/24,
  maxFinalAgeUS:Math.max(...p.map(r=>r.b.FinalAgeUS)),
  broad:p.reduce((s,r)=>s+r.b.BroadTimely-r.a.BroadTimely,0),
  sparse:p.reduce((s,r)=>s+r.b.SparseTimely-r.a.SparseTimely,0)};
});
const pass=paired.every(r=>r.p99<=1.1&&r.broad>=-.01&&r.sparse>=-.01&&r.b.FinalAgeUS<=100000);
console.log(JSON.stringify({paired,summary,pass},null,2));
