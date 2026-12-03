import assert from 'node:assert/strict';
import {tick as factorial} from '../goal8-daemon-phase-factor-v1/schedule.mjs';

export const seeds=[87618181,41927788];
const clock=process.argv[4];
assert.ok(clock==='aligned'||clock==='shifted');
const phase=clock==='aligned'?'phase00':'phase11';
export const names=['control','reserve','checkpoint','combined'];
export const suffix=['boot','reserve-boot','checkpoint-boot','checkpoint-reserve-boot'].map(x=>'large-asof-'+phase+'-'+x);
export const prefill=()=>960;
export const tick=(seed,b,j,op)=>factorial(seed,b,j,op,clock==='aligned'?0:3);
export const checkpoint=k=>k>=2;
export const measureKey='maintenance';
const nn=n=>Number.isSafeInteger(n)&&n>=0,ms=1e6;
const ops=['capture','recall','audit'];

export function measure(r,k){
  const c=r.Checkpoint;
  assert.equal(c.Published,checkpoint(k));
  assert.ok(nn(c.Start-c.Offer)&&nn(c.Done-c.Start));
  assert.ok(nn(c.Snapshot.runtime_version)&&c.Snapshot.runtime_version>0);
  assert.ok(r.Offers.every(o=>!o.Probe),'unexpected trace');
  return {snapshot:c.Snapshot,fromOfferNS:c.Done-c.Offer,serviceNS:c.Done-c.Start};
}
function matchesCut(a,b){
  return Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>b[k]===v);
}
export function compare(base,both){
  const sameCut=matchesCut(base.maintenance.snapshot,both.maintenance.snapshot);
  const serving=Object.fromEntries(ops.map(k=>[k,both.service[k].late<=base.service[k].late
    &&both.service[k].p99NS<=1.05*base.service[k].p99NS]));
  const freshness={total:both.worker.timely>=1.25*base.worker.timely,
    earlier:both.worker.cohorts.earlier.Timely>=base.worker.cohorts.earlier.Timely+25,
    ordinary:both.worker.cohorts.ordinary.Timely>=.95*base.worker.cohorts.ordinary.Timely};
  const checkpoint=both.maintenance.fromOfferNS<=100*ms;
  const restart=both.freshNS<=100*ms;
  const absolute=checkpoint&&restart&&ops.every(k=>both.service[k].late===0);
  const relative=sameCut&&both.worker.failed===0&&Object.values(serving).every(Boolean)
    &&Object.values(freshness).every(Boolean);
  return {sameCut,checkpoint,restart,serving,freshness,relative,absolute,passes:relative&&absolute};
}
export function effect(w,get){
  const a=get(w.control),r=get(w.reserve),c=get(w.checkpoint),b=get(w.combined);
  return {reserveWithoutCheckpoint:r-a,reserveWithCheckpoint:b-c,
    checkpointWithoutReserve:c-a,checkpointWithReserve:b-r,interaction:(b-c)-(r-a)};
}
export function summarize(waves){
  const comparisons=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    gates:compare(w.control,w.combined),
    cuts:Object.fromEntries(names.map(k=>[k,w[k].maintenance.snapshot.runtime_version])),
    allCutsMatch:names.every(k=>matchesCut(w[k].maintenance.snapshot,w.control.maintenance.snapshot)),
    effects:{restartNS:effect(w,x=>x.freshNS),historyMisses:effect(w,x=>x.service.audit.late),
      historyP99NS:effect(w,x=>x.service.audit.p99NS),timely:effect(w,x=>x.worker.timely)}
  }]));
  return {clock,comparisons,passes:Object.values(comparisons).every(x=>x.allCutsMatch&&x.gates.passes)};
}
