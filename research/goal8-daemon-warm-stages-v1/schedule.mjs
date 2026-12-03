import assert from 'node:assert/strict';
import {measure as loadedMeasure,verifySearch as verifyLoaded,tick as loadedTick} from '../goal8-daemon-loaded-prewarm-v1/schedule.mjs';

export const names=['aligned','alignedTrace','shifted','shiftedTrace'];
export const seeds=[45104701,128100714];
export const suffix=['phase00','phase00','phase11','phase11'].map((p,k)=>
  `large-asof-${p}-checkpoint-reserve-fixed-cut-pub-warm${k%2?'-trace':''}-boot`);
export const prefill=()=>960;
export const checkpoint=()=>true;
export const profile=k=>k%2===1;
export const tick=loadedTick;
export const measureKey='stages';
const ns=n=>Number.isSafeInteger(n)&&n>=0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const get=(o,key)=>{assert.ok(ns(o[key]),`malformed ${key}`);return o[key];};
const quant=(xs,p)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(p*xs.length)-1]:null;

export function verifySearch(r,k){
  verifyLoaded(r,1);
  assert.equal(r.NativeBefore.PhaseErrors,0);
  assert.equal(r.NativeAfter.PhaseErrors,0);
  assert.equal(r.NativeBefore.Phases?.length??0,profile(k)?288:0);
  assert.equal(r.NativeAfter.Phases?.length??0,0);
  assert.ok(r.Offers.every(o=>o.Probe==null),'unexpected response trailer');
}

export function partition(offer,r){
  assert.equal(offer.ID,r.ID);
  assert.equal(r.Invalid,false);
  const p=r.Server;
  const age=offer.Done-offer.Offer;
  assert.ok(get(p,'Attempts')>=1&&get(p,'PinCalls')<=p.Attempts&&get(p,'PinBuilds')<=p.PinCalls);
  assert.ok(get(p,'PublishedBinds')<=p.PinCalls);
  assert.ok(get(r,'JournalSpans')>0||offer.Code!==200);
  const x={pinLookup:get(p,'PinLookup'),scan:get(p,'PinScan'),decode:get(p,'PinDecode'),binding:get(p,'Binding')};
  x.nominationOther=get(p,'Search')-sum(Object.values(x));
  x.certificates=get(p,'Certificates');x.posteriors=get(p,'Posteriors');x.residualFetch=get(p,'ResidualFetch');
  x.modelOther=get(p,'Model')-x.certificates-x.posteriors-x.residualFetch;
  x.delta=get(p,'Delta');x.rankOther=get(p,'Rank')-x.delta;
  x.admission=get(r,'Admission');x.receiptWriter=get(r,'Writer');x.receiptStripe=get(r,'Stripe');
  x.journalQueue=get(r,'Queue');x.journalCommit=get(r,'Commit');
  x.journalLookup=get(r,'Lookup');x.journalWitness=get(r,'Witness');
  x.receiptOther=get(p,'Receipt')-sum([x.admission,x.receiptWriter,x.receiptStripe,x.journalQueue,x.journalCommit,x.journalLookup,x.journalWitness]);
  x.pack=get(p,'Pack');
  const core=p.Search+p.Model+p.Rank+p.Receipt+p.Pack;
  assert.ok(core<=get(p,'Service')&&p.Service<=get(p,'HTTP')&&p.HTTP<=age,'malformed nested service timings');
  x.rest=age-core;
  assert.ok(Object.values(x).every(ns),'overlapping measured phases');
  assert.equal(sum(Object.values(x)),age);
  return {id:offer.ID,age,late:offer.Code!==200||age>20e6,phase:x,pauses:get(r,'Pauses'),
    attempts:p.Attempts,warm:p.PinCalls>0&&p.PinBuilds===0&&p.PublishedBinds===p.PinCalls};
}

function describe(rows){
  if(rows.length===0)return {n:0};
  const keys=Object.keys(rows[0].phase);
  const median=Object.fromEntries(keys.map(k=>[k,quant(rows.map(r=>r.phase[k]),.5)]));
  const p95=Object.fromEntries(keys.map(k=>[k,quant(rows.map(r=>r.phase[k]),.95)]));
  const largest=Object.fromEntries(keys.map(k=>[k,rows.filter(r=>keys.every(other=>k===other||r.phase[k]>r.phase[other])).length]));
  return {n:rows.length,median,p95,largest,paused:rows.filter(r=>r.pauses>0).length,
    pauseAttempts:sum(rows.map(r=>r.pauses)),retries:rows.filter(r=>r.attempts>1).length,
    medianAge:quant(rows.map(r=>r.age),.5)};
}

export function measure(r,k){
  const charged=loadedMeasure(r);
  if(!profile(k))return {charged};
  const receipts=new Map(r.NativeBefore.Phases.map(p=>[p.ID,p]));
  assert.equal(receipts.size,288);
  const all=r.Offers.filter(o=>o.Op==='audit').map(o=>partition(o,receipts.get(o.ID)));
  const warm=all.filter(o=>o.warm);
  const tail=warm.slice().sort((a,b)=>b.age-a.age).slice(0,12);
  return {charged,coldOrFallback:describe(all.filter(o=>!o.warm)),warm:describe(warm),
    warmLate:describe(warm.filter(o=>o.late)),tail:describe(tail),tailReceipts:tail};
}

export function traceVerdict(base,trace){
  const nonHarm=Object.keys(base.service).filter(k=>['capture','recall','audit'].includes(k)).every(k=>
    trace.service[k].p99NS<=1.05*base.service[k].p99NS&&trace.service[k].late<=base.service[k].late)&&
    trace.worker.timely>=.95*base.worker.timely&&trace.worker.failed===0;
  const close=Math.abs(trace.service.audit.p99NS-base.service.audit.p99NS)<=.05*base.service.audit.p99NS;
  const ready=base.stages.charged.readiness&&trace.stages.charged.readiness;
  const t=trace.stages.tail;
  const lead=t.n===12?(Object.keys(t.largest).find(k=>k!=='rest'&&t.largest[k]>=9&&t.median[k]>=2e6)??'none'):'none';
  return {nonHarm,close,ready,lead,qualified:nonHarm&&close&&ready&&lead!=='none'};
}

export function summarize(waves){
  return {pairs:Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:traceVerdict(w.aligned,w.alignedTrace),shifted:traceVerdict(w.shifted,w.shiftedTrace)
  }]))};
}
