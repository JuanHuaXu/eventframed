import {seeds,tick as shifted} from '../goal6-daemon-audit-unphased-v1/schedule.mjs';

export {seeds};
export const suffix=['large-asof-phase00-boot','large-asof-phase01-boot','large-asof-phase10-boot','large-asof-phase11-boot'];
export const names=['aligned','other','history','both'];
export const prefill=()=>960;
export function tick(seed,block,j,op,arm){
  const burst=(block+seed%2)%2===1;
  if(op==='audit'?arm>=2:arm%2===1)return shifted(seed,block,j,op);
  switch(op){
    case 'capture':return burst?Math.floor(j/4)*100+j%4*2:j*25;
    case 'recall':return (burst?Math.floor(j/10)*100+j%10*2:j*10)+1;
    case 'audit':return Math.floor(j/3)*250+3;
    case 'rotate':return j*500+495;
    default:throw new RangeError(op);
  }
}
function effect(w,key){
  const a=w.aligned.service.audit[key],o=w.other.service.audit[key];
  const h=w.history.service.audit[key],b=w.both.service.audit[key];
  // Positive means fewer misses (or a lower p99) with that factor shifted.
  return {historyWithOtherAligned:a-h,historyWithOtherShifted:o-b,
    otherWithHistoryAligned:a-o,otherWithHistoryShifted:h-b,
    interaction:(o-b)-(a-h)};
}
export function summarize(waves){
  const effects=Object.fromEntries(Object.entries(waves).map(([seed,w])=>{
    const misses=effect(w,'late'),p99NS=effect(w,'p99NS');
    const dominates=Math.min(misses.historyWithOtherAligned,misses.historyWithOtherShifted)
      >Math.max(0,misses.otherWithHistoryAligned,misses.otherWithHistoryShifted);
    const absolute=Object.fromEntries(Object.entries(w).map(([k,r])=>
      [k,r.freshNS<=1e8&&['capture','recall','audit'].every(op=>r.service[op].late===0)]));
    return [seed,{misses,p99NS,dominates,absolute}];
  }));
  return {effects,historyDominates:Object.values(effects).every(x=>x.dominates)};
}
