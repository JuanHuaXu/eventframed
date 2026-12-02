import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const p=(a,q=.99)=>a.sort((x,y)=>x-y)[Math.ceil(a.length*q)-1]??null;
for(const [build,arms] of [['ordinary',['bounded','multiway','multiway','bounded']],['race',['bounded','multiway']]]){
 const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
 assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log)&&log.includes('ROLLBACK_GUARD absent=true'));
 let compact=[], ages=[], trace=[], seen=[];
 for(const line of log.split('\n')){
  const e=line.match(/RESTART_TRACE \S+ LAB_COMPACT (active|idle|required|multiway) (\d+)/);
  if(e)compact.push({kind:e[1],n:Number(e[2])});
  const a=line.match(/RESTART_TRACE \S+ LAB_AUDIT_AGE completed \d+ \d+ (\d+)/);
  if(a)ages.push(Number(a[1])/1000);
  const c=line.match(/PRESSURE_TRACE \S+ (\{.*\})$/);
  if(c)trace.push(JSON.parse(c[1]));
  const r=line.match(/PLACEMENT_RESTART_LOAD (.+)/);
  if(!r)continue;
  const x=JSON.parse(r[1]);seen.push(x.Arm);
  assert.deepEqual(x.Samples.map(o=>o.Index),Array.from({length:400},(_,i)=>i));
  assert.deepEqual(x.Writes.map(o=>o.Index),Array.from({length:96},(_,i)=>i));
  assert(x.Samples.filter(o=>o.Status===200).every(o=>o.Valid));
  const captures=x.Writes.filter(o=>o.Status===200);
  assert(captures.every(o=>o.Ack));
  assert.equal(x.RetiredWrites,captures.length);
  assert.equal(x.DuplicateWrites,captures.length);
  const audit=trace.find(o=>o.msg==='segmented audit shutdown');
  assert.equal(ages.length,audit.completed);
  const multi=compact.filter(e=>e.kind==='multiway').map(e=>e.n);
  assert(multi.every(n=>n===8||n===16));
  assert(x.Arm==='bounded'?multi.length===0:multi.length>0);
  const peak=Math.max(...compact.filter(e=>e.kind==='active').map(e=>e.n));
  assert(peak>0&&peak<=20);
  const start=x.ReleaseWallNS/1e6;
  const timed=trace.filter(o=>o.msg==='placement step sample'&&o.rows>0&&Date.parse(o.time)>=start&&Date.parse(o.time)<=start+95*25+100);
  const buildSamples=trace.filter(o=>o.msg==='sealed image build sample');
  assert(buildSamples.length>0);
  const byKind={};
  for(const b of buildSamples){
   const label=b.kind+':'+b.rows;
   (byKind[label]??=[]).push(Object.values(b.us).reduce((a,v)=>a+v,0)/1000);
  }
  const recall=x.Samples.filter(o=>o.Valid&&o.ElapsedUS<100000).length;
  const halves=[0,1].map(i=>captures.filter(o=>Math.floor(o.Index/48)===i&&o.ElapsedUS<100000).length);
  console.log(JSON.stringify({build,arm:x.Arm,recall,ack:captures.length,halves,peak,required:compact.filter(e=>e.kind==='required').length,
   multi:multi.length,catchup:x.CatchupImages,compactionMs:timed.reduce((a,b)=>a+(b.us.compact??0),0)/1000,
   buildMedian:Object.fromEntries(Object.entries(byKind).map(([k,v])=>[k,p(v,.5)])),
   ageP99:p(ages),dropped:audit.dropped,pass:recall>=396&&halves.every(n=>n===48)&&x.CatchupImages<=8}));
  compact=[];ages=[];trace=[];
 }
 assert.deepEqual(seen,arms);
}
