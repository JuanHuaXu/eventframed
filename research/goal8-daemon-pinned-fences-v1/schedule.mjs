import assert from 'node:assert/strict';
import {measure as baseMeasure} from '../goal8-daemon-fixed-read-v1/schedule.mjs';
import {tick as phases} from '../goal8-daemon-phase-factor-v1/schedule.mjs';
import {verifySearch as verifyPinned} from '../goal8-daemon-native-read-v1/schedule.mjs';

export const names=['aligned','alignedTrace','shifted','shiftedTrace'];
export const suffix=['phase00','phase00','phase11','phase11'].map((phase,k)=>
  `large-asof-${phase}-checkpoint-reserve-fixed${k%2?'-trace':''}-boot`);
export const seeds=[30153421,10825048];
export const prefill=()=>960;
export const checkpoint=()=>true;
export const profile=k=>k%2===1;
export const tick=(seed,block,j,op,k)=>phases(seed,block,j,op,k<2?0:3);
export const measureKey='fences';
const stageKeys=['pinLookup','scan','decode','decisionWait','decisionBind','otherNomination','model','rank',
  'receiptWait','receiptStripe','journalQueue','journalCommit','receiptOther','pack','residual'];
const n0=n=>Number.isSafeInteger(n)&&n>=0;
const sum=a=>a.reduce((s,v)=>s+v,0);
const q=(rows,p)=>rows.length?rows.slice().sort((a,b)=>a-b)[Math.ceil(p*rows.length)-1]:null;
const req=(r,key)=>{assert.ok(n0(r[key]),`invalid ${key}`);return r[key];};

export function verifySearch(r,k){
  verifyPinned(r,1);
  assert.equal(r.NativeBefore.PhaseErrors,0);
  assert.equal(r.NativeAfter.PhaseErrors,0);
  assert.equal(r.NativeAfter.Phases?.length??0,0);
  assert.equal(r.NativeBefore.Phases?.length??0,profile(k)?288:0);
  assert.ok(r.Offers.every(o=>o.Probe==null),'in-band receipt perturbation');
}

export function partition(o,r){
  assert.equal(o.ID,r.ID);
  assert.equal(r.Invalid,false);
  const p=r.Server;
  const age=o.Done-o.Offer;
  assert.ok(req(p,'Attempts')>=1&&req(p,'PinCalls')>=1&&p.PinCalls<=p.Attempts);
  assert.ok(req(p,'PinBuilds')<=p.PinCalls);
  assert.ok(req(r,'JournalSpans')>0||o.Code!==200);
  const x={pinLookup:req(p,'PinLookup'),scan:req(p,'PinScan'),decode:req(p,'PinDecode'),
    decisionWait:req(p,'DecisionWait'),decisionBind:req(p,'DecisionBind')};
  x.otherNomination=req(p,'Search')-sum(Object.values(x));
  x.model=req(p,'Model');x.rank=req(p,'Rank');x.pack=req(p,'Pack');
  x.receiptWait=req(r,'Writer');x.receiptStripe=req(r,'Stripe');
  x.journalQueue=req(r,'Queue');x.journalCommit=req(r,'Commit');
  x.receiptOther=req(p,'Receipt')-x.receiptWait-x.receiptStripe-x.journalQueue-x.journalCommit;
  const core=p.Search+x.model+x.rank+p.Receipt+x.pack;
  assert.ok(core<=req(p,'Service')&&p.Service<=req(p,'HTTP')&&p.HTTP<=age,'unreconciled parent');
  x.residual=age-core;
  assert.ok(Object.values(x).every(n0),'overlapping phase durations');
  assert.equal(sum(Object.values(x)),age);
  return {id:o.ID,age,status:o.Code,late:o.Code!==200||age>20e6,build:p.PinBuilds>0,
    attempts:p.Attempts,journalSpans:r.JournalSpans,phase:x};
}

function describe(xs){
  if(xs.length===0)return {n:0};
  const times=key=>xs.map(x=>x.phase[key]);
  return {n:xs.length,ageMedianNS:q(xs.map(x=>x.age),.5),
    medians:Object.fromEntries(stageKeys.map(key=>[key,q(times(key),.5)])),
    p95:Object.fromEntries(stageKeys.map(key=>[key,q(times(key),.95)])),
    receiptGreater:xs.filter(x=>x.phase.receiptWait>x.phase.decisionWait).length,
    decisionGreater:xs.filter(x=>x.phase.decisionWait>x.phase.receiptWait).length,
    retry:xs.filter(x=>x.attempts>1).length};
}

export function measure(r,k){
  const pinned=baseMeasure(r);
  if(!profile(k))return {pinned};
  const receipts=new Map((r.NativeBefore.Phases??[]).map(p=>[p.ID,p]));
  assert.equal(receipts.size,288);
  const all=r.Offers.filter(o=>o.Op==='audit').map(o=>partition(o,receipts.get(o.ID)));
  const warm=all.filter(x=>!x.build);
  const tops=warm.slice().sort((a,b)=>b.age-a.age).slice(0,12);
  const subtract=keys=>warm.filter(x=>x.status!==200||x.age-sum(keys.map(k=>x.phase[k]))>20e6).length;
  return {pinned,cold:describe(all.filter(x=>x.build)),warm:describe(warm),
    warmLate:describe(warm.filter(x=>x.late)),warmTail:describe(tops),tailReceipts:tops,
    fixedTraceMisses:{observed:subtract([]),withoutDecision:subtract(['decisionWait']),
      withoutReceipt:subtract(['receiptWait']),withoutBoth:subtract(['decisionWait','receiptWait'])}};
}

export function compare(base,traced){
  const serving=Object.fromEntries(['capture','recall','audit'].map(k=>[k,
    traced.service[k].p99NS<=1.05*base.service[k].p99NS&&traced.service[k].late<=base.service[k].late]));
  const worker=traced.worker.timely>=.95*base.worker.timely&&traced.worker.failed===0;
  const nonHarm=Object.values(serving).every(Boolean)&&worker;
  const closeHistoricalP99=Math.abs(traced.service.audit.p99NS-base.service.audit.p99NS)<=.05*base.service.audit.p99NS;
  const t=traced.fences.warmTail;
  const candidate=k=>t.n===12&&t[k+'Greater']>=9&&t.medians[k+'Wait']>=2e6;
  return {serving,worker,nonHarm,closeHistoricalP99,
    lead:candidate('receipt')?'receipt':candidate('decision')?'decision':'neither'};
}

export function summarize(waves){
  const pairs=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:compare(w.aligned,w.alignedTrace),shifted:compare(w.shifted,w.shiftedTrace)
  }]));
  return {pairs};
}
