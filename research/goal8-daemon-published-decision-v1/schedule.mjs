import assert from 'node:assert/strict';
import {compare,measure as pinnedMeasure} from '../goal8-daemon-fixed-read-v1/schedule.mjs';
import {tick as clockTick} from '../goal8-daemon-phase-factor-v1/schedule.mjs';
import {verifySearch as verifyCut} from '../goal8-daemon-cut-receipt-v1/schedule.mjs';

export const seeds=[102317099,38066219];
export const names=['stock','cut','decision','combined'];
const clock=process.argv[4];
assert.ok(clock==='aligned'||clock==='shifted');
const phase=clock==='aligned'?'phase00':'phase11';
export const suffix=['','-cut','-pub','-cut-pub'].map(x=>`large-asof-${phase}-checkpoint-reserve-fixed${x}-boot`);
export const prefill=()=>960;
export const checkpoint=()=>true;
export const tick=(seed,block,j,op)=>clockTick(seed,block,j,op,clock==='aligned'?0:3);
export const measureKey='publications';

export function verifySearch(r,k){
  verifyCut(r,k);
  const p=r.NativeBefore.DecisionPublication;
  if(k>=2){
    assert.ok(p.Published>0&&p.Binds>=Math.ceil(.95*r.NativeBefore.FixedRead.Hits),JSON.stringify(p));
    assert.equal(p.Binds+p.Fallback,r.NativeBefore.FixedRead.Hits);
  }else assert.ok(Object.values(p).every(x=>x===0));
}

export const measure=r=>({decision:r.NativeBefore.DecisionPublication,receipt:r.NativeBefore.CutReceipt,pinned:pinnedMeasure(r)});

export function contrast(w,get){
  const b=get(w.stock),c=get(w.cut),d=get(w.decision),z=get(w.combined);
  return {cutAlone:c-b,decisionAlone:d-b,combined:z-b,interaction:z-c-d+b};
}
export function summarize(waves){
  const pairs=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    cut:compare(w.stock,w.cut),decision:compare(w.stock,w.decision),combined:compare(w.stock,w.combined),
    differences:{misses:contrast(w,r=>r.service.audit.late),p99NS:contrast(w,r=>r.service.audit.p99NS),
      timely:contrast(w,r=>r.worker.timely),restartNS:contrast(w,r=>r.freshNS)}
  }]));
  return {clock,pairs,passes:Object.values(pairs).every(x=>x.combined.relative&&x.combined.absolute)};
}
