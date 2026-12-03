import assert from 'node:assert/strict';
import {compare,measure as pinnedMeasure} from '../goal8-daemon-fixed-read-v1/schedule.mjs';
import {tick as clockTick} from '../goal8-daemon-phase-factor-v1/schedule.mjs';
import {verifySearch as verifyCut} from '../goal8-daemon-cut-receipt-v1/schedule.mjs';

export const names=['aligned','alignedWarm','shifted','shiftedWarm'];
export const seeds=[145010683,52719428];
export const suffix=['phase00','phase00','phase11','phase11'].map((p,k)=>
  `large-asof-${p}-checkpoint-reserve-fixed-cut-pub${k%2?'-warm':''}-boot`);
export const prefill=()=>960;
export const checkpoint=()=>true;
export const tick=(seed,block,j,op,k)=>clockTick(seed,block,j,op,k<2?0:3);
export const measureKey='charged';
const ms=1e6;
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const firstIDs=new Set(['audit-000','audit-001','audit-002']);

export function verifyPlan(p,k){
  assert.equal(p.Offer,-45*ms);assert.equal(p.Expires,-5*ms);
  assert.ok(nn(p.Start-p.Offer)&&nn(p.Done-p.Start),'inconsistent readiness clock');
  assert.equal(p.Error,'');assert.equal(p.Code,200);
  const f=p.Proof;
  if(f.Ready){
    assert.ok(k%2&&f.Accepted&&f.Attempted&&!f.Reused&&f.Failure==='');
    assert.ok(f.Rows===720&&f.NativeBytes>0&&f.NativeBytes<=32*1024*1024);
    assert.ok(f.PayloadBytes>0&&f.PayloadBytes<=4*1024*1024);
    assert.ok(f.BuildNS>0&&f.BuildElapsedNS>=f.BuildNS&&p.Done-p.Start>=f.BuildElapsedNS);
    assert.ok(f.ProcessCPUNS>=0);
  }else if(!(k%2)){
    assert.ok(f.Accepted&&!f.Attempted&&!f.Ready&&f.Failure==='');
  }else{
    assert.ok(f.Failure!=='','unaccounted failed readiness');
  }
}
export function verifySearch(r,k){
  verifyCut(r,1);
  assert.equal(r.NativeBefore.DecisionPublication.Binds,r.NativeBefore.FixedRead.Hits);
  verifyPlan(r.Plan,k);
  if(r.Plan.Proof.Ready)assert.equal(r.Plan.Proof.BuildNS,r.NativeBefore.FixedRead.BuildNS);
}
export function measure(r){
  const p=r.Plan,f=p.Proof;
  const first=r.Offers.filter(o=>o.Op==='audit'&&firstIDs.has(o.ID));
  assert.equal(first.length,3);
  const readiness=f.Ready&&p.Done<=p.Expires;
  return {plan:p,readiness,chargedNS:p.Done-p.Offer,firstMisses:first.filter(o=>o.Code!==200||o.Done-o.Offer>20*ms).length,
    firstMaxNS:Math.max(...first.map(o=>o.Done-o.Offer)),pinned:pinnedMeasure(r)};
}
export function compareWarm(base,candidate){
  return {...compare(base,candidate),ready:candidate.charged.readiness};
}
export function summarize(waves){
  const pairs=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:compareWarm(w.aligned,w.alignedWarm),shifted:compareWarm(w.shifted,w.shiftedWarm)
  }]));
  return {pairs,passes:Object.values(pairs).flatMap(Object.values).every(x=>x.relative&&x.absolute&&x.ready)};
}
