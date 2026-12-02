import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const sum=x=>x.reduce((a,b)=>a+b,0),ms=x=>x/1e6;
const p50=x=>x.length?x.toSorted((a,b)=>a-b)[Math.ceil(.5*x.length)-1]:null;
function timestamp(s){
  const m=s.match(/^(.*?)(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})$/);
  assert(m,s);
  return BigInt(Date.parse(m[1]+m[3]))*1000000n+BigInt((m[2]??'').padEnd(9,'0').slice(0,9));
}
function summarize(wave,steps,attempts,waits,prefix){
  const start=timestamp(wave.ReadyWall),end=start+2475000000n;
  const inside=x=>x.at>=start&&x.at<end;
  const batches=steps.filter(inside);
  const pairs=attempts.filter(inside);
  assert(batches.length>0&&pairs.length>0);
  const completed=pairs.filter(x=>x.mode==='complete'&&x.times[3]>0);
  const pinned=pairs.filter(x=>x.mode==='pinned');
  const totalRows=sum(batches.map(x=>x.rows));
  const wrapper=Object.fromEntries(['sweep','attempt','pinBackoff','total'].map((k,i)=>[
    k,ms(sum(batches.map(x=>x.times[i]))),
  ]));
  const parts=Object.fromEntries(['ownerLock','manifest','digest','nativeDelete','storageCommit','marker','total'].map((k,i)=>[
    k,ms(sum(completed.map(x=>x.times[i]))),
  ]));
  assert(completed.length>0);
  for(const s of batches)assert(s.times[3]>=sum(s.times.slice(0,3)));
  for(const a of completed)assert(a.times[3]>=a.times[4]&&a.times[6]>=sum([0,1,2,3,5].map(i=>a.times[i])));
  const byOutcome={};
  for(const x of waits.filter(r=>r.id.startsWith(prefix))){
    (byOutcome[x.result]??=[]).push(x.us/1000);
  }
  return {totalRows,wrapper,wrapperMsPerRow:wrapper.total/totalRows,
    pairCount:completed.length,pairRows:sum(completed.map(x=>x.rows)),pair:parts,
    pairPerAttempt:Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v/completed.length])),
    pinnedAttempts:pinned.length,pinnedAttemptMs:ms(sum(pinned.map(x=>x.times[6]))),
    capacity:Object.fromEntries(Object.entries(byOutcome).map(([k,v])=>[k,{count:v.length,medianMs:p50(v)}]))};
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const arms=[];
  let steps=[],pairs=[],waits=[];
  for(const line of log.split('\n')){
    const s=line.match(/LAB_RESUMED_RECLAIM (\d+) (\d+) (\d+) \d+((?: \d+){4})$/);
    if(s)steps.push({at:BigInt(s[1]),rev:Number(s[2]),rows:Number(s[3]),times:s[4].trim().split(' ').map(Number)});
    const p=line.match(/LAB_RESUMED_PAIR (\d+) (\d+) (\d+) (\w+)((?: \d+){7})$/);
    if(p)pairs.push({at:BigInt(p[1]),rev:Number(p[2]),rows:Number(p[3]),mode:p[4],times:p[5].trim().split(' ').map(Number)});
    if(line.trim().startsWith('{')&&line.includes('"msg":"capture capacity wait"'))waits.push(JSON.parse(line.trim()));
    const r=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!r)continue;
    const {First,Resumed}=JSON.parse(r[1]);
    arms.push(First.Arm);
    console.log(JSON.stringify({build,arm:First.Arm,first:summarize(First,steps,pairs,waits,'mixed-reopen-'),
      resumed:summarize(Resumed,steps,pairs,waits,'resumed-reopen-')}));
    steps=[];pairs=[];waits=[];
  }
  assert.deepEqual(arms,['staged','ragged','ragged','staged']);
}
