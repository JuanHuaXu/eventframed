import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const folder=process.argv[2];
const read=name=>readFileSync(join(folder,name+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const rows=read('timings'), cold=read('cold');
assert.equal(rows.length,16);
assert.equal(cold.length,60);
const median=a=>{const b=a.toSorted((x,y)=>x-y),i=b.length>>1;return (b[i]+b[i-1])/2};
const coldSummary=[2048,8192].map(docs=>{
 const pairs=[];
 for(let layout=0;layout<3;layout++)for(let rep=0;rep<5;rep++){
  const set=cold.filter(r=>r.Docs===docs&&r.Layout===layout&&r.Repeat===rep);
  const a=set.find(r=>!r.Lean),b=set.find(r=>r.Lean);
  assert(set.length===2&&a&&b&&[a,b].every(r=>r.Bytes>0&&r.NS>0));
  pairs.push({bytes:b.Bytes/a.Bytes,wall:b.NS/a.NS});
 }
 const middle=a=>a.toSorted((x,y)=>x-y)[7];
 return {docs,bytes:middle(pairs.map(x=>x.bytes)),wall:middle(pairs.map(x=>x.wall))};
});
const pairs=[];
for(const rate of [9000,12000])for(let pair=0;pair<4;pair++){
 const s=rows.filter(r=>r.Pair===pair&&r.Rate===rate);
 const a=s.find(r=>r.Builder==='baseline'),b=s.find(r=>r.Builder==='lean');
 assert(s.length===2&&a&&b);
 for(const r of s){
  assert(r.Arm==='hybrid'&&r.Recorder==='digest'&&r.BodiesAtDrain===0&&r.Calls===800&&r.Dense>0);
  assert.equal(r.SparseTimely+r.BroadTimely+r.Late+r.Cancelled+r.Refused,800);
  assert.equal(r.Built+r.Replaced,6);
  assert(r.FinalGen===6&&r.Remaining===0&&r.PeakTables<=2&&r.MaxIndexes<=3&&r.Charge<=262144);
  assert(r.PeakBytes>0&&r.BuildUS>0&&r.FinalAgeUS>0&&r.P99US>0);
 }
 const peak=b.PeakBytes/a.PeakBytes, wall=b.BuildUS/a.BuildUS, p99=b.P99US/a.P99US,age=b.FinalAgeUS/a.FinalAgeUS;
 const broad=(b.BroadTimely-a.BroadTimely)/533,sparse=(b.SparseTimely-a.SparseTimely)/267;
 pairs.push({rate,pair,a,b,peak,wall,p99,age,broad,sparse,
  guard:p99<=1.1&&age<=1.1&&sparse>=-.01&&broad>=-.01});
}
const load=[9000,12000].map(rate=>{
 const set=pairs.filter(r=>r.rate===rate);
 return {rate,peak:median(set.map(x=>x.peak)),wall:median(set.map(x=>x.wall))};
});
console.log(JSON.stringify({cold:coldSummary,pairs,load,pass:coldSummary.every(r=>r.bytes<=.85)&&
 load.every(r=>r.peak<=.9)&&pairs.every(r=>r.guard)},null,2));
