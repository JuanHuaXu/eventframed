import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const median=xs=>{
  if(!xs.length)return null;
  const a=xs.toSorted((a,b)=>a-b);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2000;
};
const quantile=(xs,q)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*q)-1]/1000:null;
const wave=(w,n)=>{
  assert.equal(w.Capture.length,n);
  assert.equal(w.Recall.length,400);
  const acked=w.Capture.filter(c=>c.Ack);
  assert.equal(acked.length,w.Retired);
  const timely=acked.filter(c=>c.ElapsedUS<100000).length;
  const recall=w.Recall.filter(c=>c.Valid&&c.ElapsedUS<100000).length;
  return {timely,acked:acked.length,late:acked.length-timely,busy:n-acked.length,recall,
    ackP99Ms:quantile(acked.map(c=>c.ElapsedUS),.99),
    validRecallP99Ms:quantile(w.Recall.filter(c=>c.Valid).map(c=>c.ElapsedUS),.99)};
};
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  for(const cut of ['private:before-sync','private:after-sync','seal:before','seal:during','seal:after','reclaim:after-native','retire:during','retire:after']){
    assert(log.includes('EIGHT_RECLAIM_CUT '+cut+' SIGKILL'),cut);
  }
  assert(log.includes('PRIVATE_SYNC_FAILURE_EXACT receipts=8 manifest=append'));
  assert.equal((log.match(/EIGHT_RECLAIM_EXACT manifest=8 native=0 replay=8 view=8/g)??[]).length,8);
  const expected=['control','candidate','candidate','control'], rows=[];
  let row;
  for(const line of log.split('\n')){
    const arm=line.match(/^=== RUN\s+TestResearchFullBacklogRestart\/(control|trace)-\d+$/);
    if(arm){
      assert(!row);
      row={build,arm:arm[1]==='trace'?'candidate':'control',verified:0,samples:[],ages:[]};
    }
    if(!row)continue;
    if(line.includes('LAB_PRIVATE_SYNC_VERIFIED 8'))row.verified++;
    if(line.includes('HEADROOM_KILLED rows=8'))row.killed=true;
    if(line.includes('BACKLOG_RECOVERED rows=8 markers=retired exact_replay=true history=true'))row.recovered=true;
    const age=line.match(/LAB_AUDIT_AGE completed \d+ \d+ (\d+)$/);
    if(age)row.ages.push(+age[1]);
    const s=line.trim();
    if(s.startsWith('{')&&s.includes('"msg":"sealed image build sample"')){
      const x=JSON.parse(s);
      if(x.kind==='seal_batch'&&x.rows===8&&Number.isFinite(x.us.close))row.samples.push(x);
    }
    if(s.startsWith('{')&&s.includes('"msg":"segmented audit shutdown"')){
      const a=JSON.parse(s);
      row.audits={accepted:a.accepted,completed:a.completed,failed:a.failed,images:a.images};
    }
    const report=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!report)continue;
    const {First,Resumed}=JSON.parse(report[1]);
    const first=wave(First,96),resumed=wave(Resumed,160);
    assert(row.killed&&row.recovered);
    assert.equal(row.audits.completed,row.audits.accepted);
    assert.equal(row.audits.failed,0);
    assert.equal(row.verified,row.arm==='candidate'?row.samples.length:0);
    const from=Date.parse(Resumed.ReadyWall);
    const resumedCloses=row.samples.filter(s=>Date.parse(s.time)>=from).map(s=>s.us.close);
    assert(Number.isFinite(from));
    const {samples,ages,...fields}=row;
    rows.push(row.arm);
    console.log(JSON.stringify({...fields,first,resumed,exitToFirstAckMs:(First.ExitToReadyUS+
      Math.min(...First.Capture.filter(c=>c.Ack).map(c=>c.FinishedUS)))/1000,
      eightCloses:samples.length,resumedEightCloses:resumedCloses.length,
      auditAgeSamples:ages.length,auditAgeP95Ms:quantile(ages,.95),
      resumedEightCloseMedianMs:median(resumedCloses)}));
    row=undefined;
  }
  assert.deepEqual(rows,expected);
  assert(!row);
}
