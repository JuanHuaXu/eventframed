import assert from 'node:assert/strict';
import {seeds,tick as factorial} from '../goal8-daemon-phase-factor-v1/schedule.mjs';

export {seeds};
export const suffix=['large-asof-phase00-boot','large-asof-phase00-trace-boot',
  'large-asof-phase11-boot','large-asof-phase11-trace-boot'];
export const names=['aligned','alignedTrace','shifted','shiftedTrace'];
export const prefill=()=>960;
export const profile=k=>k%2===1;
export const tick=(seed,block,j,op,k)=>factorial(seed,block,j,op,k<2?0:3);
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function intersect([a,b],[c,d]){
  const lo=Math.max(a,c),hi=Math.min(b,d);
  return hi>lo?[lo,hi]:null;
}
function union(xs){
  const spans=xs.filter(Boolean).sort((a,b)=>a[0]-b[0]),out=[];
  for(const x of spans){
    const last=out.at(-1);
    if(last&&last[1]>=x[0])last[1]=Math.max(last[1],x[1]);
    else out.push(x.slice());
  }
  return out;
}
const duration=xs=>sum(xs.map(([a,b])=>b-a));
const held=w=>[w.Acquired,w.Released];
const queued=w=>[w.Asked,w.Acquired];
const intersects=(withSpan,windows,get)=>windows.map(w=>intersect(withSpan,get(w))).filter(Boolean);

export function classify(span,exclusive,shared){
  assert.ok(span.length===2&&span.every(nn)&&span[1]>=span[0]);
  const actual=intersects(span,exclusive,held),pending=union(intersects(span,exclusive,queued));
  const owner=union(actual),sharedInPending=union(pending.flatMap(p=>intersects(p,shared,held)));
  const wall=span[1]-span[0],covered=duration(owner),between=owner.length?span[1]-owner.at(-1)[1]:null;
  assert.ok(covered<=wall);
  return {wall,covered,uncovered:wall-covered,pending:duration(pending),pendingWithShared:duration(sharedInPending),
    capture:duration(intersects(span,exclusive.filter(w=>w.Kind==='capture'),held)),
    maintenance:duration(intersects(span,exclusive.filter(w=>w.Kind==='maintenance'),held)),
    ownerCount:actual.length,between,ownerAtStart:exclusive.some(w=>w.Acquired<=span[0]&&span[0]<w.Released)};
}

function totals(xs){
  return {windows:xs.length,long:xs.filter(x=>x.wall>=1e6).length,
    ...Object.fromEntries(['wall','covered','uncovered','pending','pendingWithShared','capture','maintenance']
      .map(k=>[k,sum(xs.map(x=>x[k]))])),
    ownerAtStart:xs.filter(x=>x.ownerAtStart).length,
    multipleOwners:xs.filter(x=>x.ownerCount>=2).length,
    longWithOwner:xs.filter(x=>x.wall>=1e6&&x.ownerCount>0).length,
    releaseToRead:sum(xs.map(x=>x.between??0))};
}

export function capturePhases(event,writer){
  const captures=writer.filter(w=>w.Kind==='capture');
  assert.equal(event.length,captures.length,'capture lock vectors are incomplete');
  const matched=new Set();
  for(const e of event){
    const owner=captures.find(w=>w.Acquired<=e.Asked&&e.Released<=w.Released);
    assert.ok(owner&&!matched.has(owner),'cannot uniquely pair nested capture locks');
    matched.add(owner);
  }
  return {pending:event.map(queued),held:event.map(held)};
}

export function measure(r,k){
  const earlier=r.Offers.filter(o=>o.Op==='audit');
  assert.equal(earlier.length,288);
  for(const o of r.Offers)assert.equal(Boolean(o.Probe),profile(k)&&o.Op==='audit','trace contamination or loss');
  const raw=r.NativeBefore.Ownership;
  assert.equal(raw.Dropped,0,'ownership log overflow');
  const rows=raw.Rows??[];
  if(!profile(k)){assert.equal(rows.length,0);return null;}
  assert.ok(rows.length>0&&rows.length<=8192);
  const ew=[],ww=[],shared=[],rotations=[];
  for(const w of rows){
    assert.ok([w.Asked,w.Acquired,w.Released].every(nn)&&w.Asked<=w.Acquired&&w.Acquired<=w.Released);
    if(w.Resource==='event'){assert.equal(w.Kind,'capture');ew.push(w);}
    else if(w.Resource==='write'&&w.Kind==='receipt-shared')shared.push(w);
    else if(w.Resource==='write'){
      assert.ok(['capture','maintenance'].includes(w.Kind));ww.push(w);
    }else{
      assert.ok(w.Resource==='journal'&&w.Kind==='rotation-call');
      rotations.push(w);
    }
  }
  assert.equal(rotations.length,40);
  assert.equal(ww.filter(w=>w.Kind==='maintenance').length,1);
  assert.ok(ew.length>0&&shared.length>=r.LiveJournals-2);
  for(const list of [ew,ww]){
    list.sort((a,b)=>a.Acquired-b.Acquired);
    assert.ok(list.every((w,i)=>i===0||list[i-1].Released<=w.Acquired),'overlapping exclusive owners');
  }
  const nested=capturePhases(ew,ww);
  const observations=earlier.map(o=>{
    const p=o.Probe.Server,js=o.Probe.Journals??[];
    assert.ok(p.EventWaits?.length>=1&&p.Attempts>=p.EventWaits.length);
    assert.ok(nn(p.HTTP)&&p.HTTP<=o.ClientNS&&o.ClientNS<=o.Done-o.Start);
    const e=p.EventWaits.map(x=>classify(x,ew,[]));
    const w=js.map(j=>{
      const x=classify(j.WriterWait,ww,shared);
      const captureWaitingEvent=duration(nested.pending.map(t=>intersect(j.WriterWait,t)).filter(Boolean));
      const captureHoldingEvent=duration(nested.held.map(t=>intersect(j.WriterWait,t)).filter(Boolean));
      assert.ok(captureWaitingEvent+captureHoldingEvent<=x.capture);
      return {...x,captureWaitingEvent,captureHoldingEvent};
    });
    assert.ok(sum(e.map(x=>x.wall))<=p.Search&&sum(w.map(x=>x.wall))<=p.Receipt);
    return {age:o.Done-o.Offer,miss:o.Code!==200||o.Done-o.Offer>20e6,e,w,
      journalQueueNS:sum(js.map(j=>j.journal_queue_ns??0)),journalCommitNS:sum(js.map(j=>j.journal_commit_ns??0))};
  });
  const tail=observations.slice().sort((a,b)=>b.age-a.age).slice(0,12);
  const strata=xs=>{
    const w=xs.flatMap(x=>x.w);
    return {offers:xs.length,event:totals(xs.flatMap(x=>x.e)),write:{
      ...totals(w),captureWaitingEvent:sum(w.map(x=>x.captureWaitingEvent)),
      captureHoldingEvent:sum(w.map(x=>x.captureHoldingEvent))},
      journalQueueNS:sum(xs.map(x=>x.journalQueueNS)),journalCommitNS:sum(xs.map(x=>x.journalCommitNS))};
  };
  return {logged:rows.length,owners:{event:ew.length,write:ww.length,shared:shared.length,rotations:rotations.length},
    all:strata(observations),late:strata(observations.filter(x=>x.miss)),
    timely:strata(observations.filter(x=>!x.miss)),tail:strata(tail)};
}
export function summarize(waves){
  const checks=(base,trace)=>Object.fromEntries(['capture','recall','audit'].map(op=>[
    op,trace.service[op].p99NS<=1.05*base.service[op].p99NS&&trace.service[op].late<=base.service[op].late
  ]));
  return {perturbation:Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:checks(w.aligned,w.alignedTrace),shifted:checks(w.shifted,w.shiftedTrace)
  }]))};
}
