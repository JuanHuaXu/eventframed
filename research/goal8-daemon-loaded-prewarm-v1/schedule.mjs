import assert from 'node:assert/strict';
import {measure as baseMeasure,compareWarm as baseCompare,tick as baseTick} from '../goal8-daemon-charged-prewarm-v1/schedule.mjs';
export * from '../goal8-daemon-charged-prewarm-v1/schedule.mjs';

export const seeds=[92271407,118748728];
export const leadMS=950;
export const tick=(seed,b,j,op,k)=>baseTick(seed,b,j,op,k)-(['capture','recall'].includes(op)?leadMS:0);
const ms=1e6;
const p99=xs=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(.99*xs.length)-1]:null;
const upTo=(o,t)=>o.Offer<t;

export function competingWork(r){
  const results={};
  const p=r.Plan;
  for(const op of ['capture','recall']){
    const xs=r.Offers.filter(o=>o.Op===op);
    const already=xs.filter(o=>o.Done<=p.Offer&&o.Code===200);
    const near=xs.filter(o=>o.Offer>=-100*ms&&upTo(o,0));
    const overlaps=xs.filter(o=>o.Start<p.Done&&o.Done>p.Start);
    assert.ok(already.length>=(op==='capture'?30:75),`insufficient active ${op} before the plan`);
    assert.ok(near.length>0,`no competing ${op} offers near preparation`);
    results[op]={precedingCompleted:already.length,nearOffered:near.length,
      nearMisses:near.filter(o=>o.Code!==200||o.Done-o.Offer>100*ms).length,
      nearP99NS:p99(near.map(o=>o.Done-o.Offer)),overlapping:overlaps.length};
  }
  return results;
}

export function measure(r){return {...baseMeasure(r),competing:competingWork(r)};}

export function compareWarm(base,warm){
  const result=baseCompare(base,warm);
  const exposure=Object.values(warm.charged.competing).reduce((n,v)=>n+v.overlapping,0);
  const near=Object.fromEntries(['capture','recall'].map(k=>[k,
    warm.charged.competing[k].nearMisses<=base.charged.competing[k].nearMisses]));
  return {...result,exposure,near,qualified:result.relative&&result.absolute&&result.ready&&exposure>0&&Object.values(near).every(Boolean)};
}
export function summarize(waves){
  const pairs=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:compareWarm(w.aligned,w.alignedWarm),shifted:compareWarm(w.shifted,w.shiftedWarm)
  }]));
  return {pairs,passes:Object.values(pairs).flatMap(Object.values).every(x=>x.qualified)};
}
