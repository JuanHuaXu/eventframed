import assert from 'node:assert/strict';
import {measure as ownerMeasure} from '../goal8-daemon-writer-owner-v1/schedule.mjs';
export {seeds,suffix,names,prefill,profile,tick,summarize} from '../goal8-daemon-writer-owner-v1/schedule.mjs';
import {profile} from '../goal8-daemon-writer-owner-v1/schedule.mjs';

const nn=n=>Number.isSafeInteger(n)&&n>=0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const keys=['lockSetup','preTransaction','staging','transactionState','indexPreparation',
  'nativeStorage','nativePublication','storePublication','noTransaction'];
const nestedKeys=['walBeforeAppend','walAppend','walSyncBoundary','checkpoint'];
const pctl=(xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1]:null;
const overlap=([a,b],[x,y])=>Math.max(0,Math.min(b,y)-Math.max(a,x));
const ordered=xs=>xs.every((x,i)=>nn(x)&&x>0&&(i===0||x>=xs[i-1]));
const match=(key,a,b)=>({key,interval:[a,b]});

export function split(owner,group){
  const {Count,New,Stamps:s}=group;
  assert.ok(Number.isInteger(Count)&&Count>=1&&Count<=4&&nn(New)&&New<=Count);
  assert.equal(s.length,15);
  assert.ok(s.every(nn)&&ordered([owner.Acquired,s[0],s[9],owner.Released]),'invalid event hold');
  if(New===0){
    assert.ok(s.every((x,i)=>i===0||i===9||x===0),'unexpected duplicate-only transaction');
    return {phases:[match('noTransaction',owner.Acquired,owner.Released)],nested:[],rows:New};
  }
  assert.ok(ordered(s.slice(0,10)),'missing or misordered transaction phase');
  const outer=[owner.Acquired,s[0],s[1],s[2],s[3],s[5],s[6],s[8],owner.Released];
  assert.ok(ordered(outer),'nonmonotone partition');
  const phases=keys.slice(0,-1).map((key,i)=>match(key,outer[i],outer[i+1]));
  const nested=[];
  if(s[10]||s[11]){
    assert.ok(ordered([s[5],s[10],s[11],s[6]]),'WAL outside storage');
    nested.push(match('walBeforeAppend',s[5],s[10]),match('walAppend',s[10],s[11]));
  }
  if(s[12]){
    assert.ok(ordered([s[11],s[12],s[6]]),'WAL sync mark outside storage');
    // The pinned engine calls syncWALLocked between these two marks.
    nested.push(match('walSyncBoundary',s[11],s[12]));
  }
  if(s[13]||s[14]){
    assert.ok(ordered([s[12]||s[11]||s[5],s[13],s[14],s[6]]),'checkpoint outside storage');
    nested.push(match('checkpoint',s[13],s[14]));
  }
  return {phases,nested,rows:New};
}

function totals(captures,waits){
  const shape=Object.fromEntries([...keys,...nestedKeys].map(k=>[k,0]));
  for(const x of captures)for(const p of [...x.phases,...x.nested]){
    shape[p.key]+=waits?sum(waits.map(w=>overlap(w,p.interval))):p.interval[1]-p.interval[0];
  }
  return shape;
}
export function measure(r,k){
  const owner=ownerMeasure(r,k),raw=r.NativeBefore.CapturePhases;
  assert.equal(raw.Dropped,0,'capture phase log overflow');
  const phases=raw.Rows??[];
  if(!profile(k)){assert.equal(phases.length,0);return null;}
  const windows=r.NativeBefore.Ownership.Rows.filter(w=>w.Resource==='event'&&w.Kind==='capture')
    .sort((a,b)=>a.Acquired-b.Acquired);
  assert.equal(windows.length,phases.length,'incomplete capture phase trace');
  const work=phases.slice().sort((a,b)=>a.Stamps[0]-b.Stamps[0]);
  const captures=windows.map((w,i)=>split(w,work[i]));
  const hold=totals(captures),wall=sum(windows.map(w=>w.Released-w.Acquired));
  assert.equal(sum(keys.map(key=>hold[key])),wall,'event hold partition incomplete');
  assert.ok(sum(nestedKeys.map(key=>hold[key]))<=hold.nativeStorage);
  const hist=r.Offers.filter(x=>x.Op==='audit');
  const duration=x=>x.Done-x.Offer;
  const tail=hist.slice().sort((a,b)=>duration(b)-duration(a)).slice(0,12);
  const byOverlap=(offers,stage)=>{
    const event=totals(captures,offers.flatMap(o=>o.Probe.Server.EventWaits));
    const write=totals(captures,offers.flatMap(o=>(o.Probe.Journals??[]).map(j=>j.WriterWait)));
    assert.equal(sum(keys.map(key=>event[key])),owner[stage].event.capture);
    assert.equal(sum(keys.map(key=>write[key])),owner[stage].write.captureHoldingEvent);
    return {event,write};
  };
  const commits=captures.filter(c=>c.rows>0);
  return {...owner,capturePhases:{groups:captures.length,commits:commits.length,
    rows:sum(commits.map(c=>c.rows)),hold,wall,
    percentile95:Object.fromEntries(keys.map(key=>[key,
      pctl(commits.map(c=>{const p=c.phases.find(p=>p.key===key);return p?p.interval[1]-p.interval[0]:0;}),.95)])),
    autoCheckpointLargerThan1MS:commits.filter(c=>c.nested.some(p=>p.key==='checkpoint'&&p.interval[1]-p.interval[0]>=1e6)).length,
    overlaps:{all:byOverlap(hist,'all'),tail:byOverlap(tail,'tail')}}};
}
