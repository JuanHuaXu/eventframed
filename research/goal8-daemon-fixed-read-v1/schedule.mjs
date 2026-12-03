import assert from 'node:assert/strict';
import {seeds,tick as factorial} from '../goal8-daemon-phase-factor-v1/schedule.mjs';
export {seeds};
export const names=['aligned','alignedFixed','shifted','shiftedFixed'];
export const suffix=['phase00','phase00','phase11','phase11'].map((phase,k)=>
  `large-asof-${phase}-checkpoint-reserve${k%2?'-fixed':''}-boot`);
export const prefill=()=>960;
export const checkpoint=()=>true;
export const tick=(seed,block,j,op,k)=>factorial(seed,block,j,op,k<2?0:3);
export const measureKey='fixedRead';
export function verifySearch(r,k){
  const before=r.NativeBefore, after=r.NativeAfter, f=before.FixedRead;
  assert.equal(before.FlatAsOf.Fallbacks,0);
  if(k%2){
    assert.ok(f.Hits>0&&f.Searches>0&&f.Hits+f.Searches>=288,JSON.stringify(f));
    assert.ok(f.Entries<=32&&f.Bytes<=4*1024*1024);
    assert.equal(before.FixedExact,12);
    assert.equal(after.FixedExact,12);
  }else{
    assert.ok(before.FlatAsOf.Filtered>=288);
    assert.ok(Object.values(f).every(x=>x===0));
  }
}
export function measure(r){
  const cohort={repeated:[],distinct:[]};
  for(const o of r.Offers.filter(o=>o.Op==='audit')){
    assert.match(o.ID,/^audit-\d+$/);
    cohort[Number(o.ID.slice(6))%2?'distinct':'repeated'].push(o);
  }
  const demand=Object.fromEntries(Object.entries(cohort).map(([name,offers])=>{
    assert.equal(offers.length,144);
    const ages=offers.map(o=>o.Done-o.Offer).sort((a,b)=>a-b);
    return [name,{p99NS:ages[Math.ceil(.99*ages.length)-1],late:offers.filter(o=>o.Code!==200||o.Done-o.Offer>20e6).length}];
  }));
  return {...r.NativeBefore.FixedRead,demand};
}
const lanes=['recall','capture'];
export function compare(base,cache){
  const historical=cache.service.audit.late<=base.service.audit.late&&
    cache.service.audit.p99NS<=.95*base.service.audit.p99NS;
  const serving=lanes.every(l=>cache.service[l].late<=base.service[l].late&&
    cache.service[l].p99NS<=1.05*base.service[l].p99NS);
  const worker=cache.worker.timely>=.95*base.worker.timely&&cache.worker.failed===0;
  const restart=cache.freshNS<=1.05*base.freshNS;
  const absolute=cache.freshNS<=1e8&&[...lanes,'audit'].every(l=>cache.service[l].late===0);
  return {historical,serving,worker,restart,absolute,relative:historical&&serving&&worker&&restart};
}
export function summarize(waves){
  const pairs=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:compare(w.aligned,w.alignedFixed),shifted:compare(w.shifted,w.shiftedFixed)
  }]));
  const all=Object.values(pairs).flatMap(x=>Object.values(x));
  return {pairs,passes:all.every(p=>p.relative&&p.absolute)};
}
