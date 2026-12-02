import {rng} from '../goal7-witness-lanes-v1/lanes.mjs';

export function releasedRisk(receipts,cutoff) {
  const seen=new Set(), counts=new Map();
  // The supplied ledger is in nondecreasing release order.
  for(let i=receipts.length-1;i>=0;i--){
    const row=receipts[i];
    if(row.released>cutoff||!row.independent||seen.has(row.id))continue;
    seen.add(row.id);
    let c=counts.get(row.cohort);
    if(!c){c={n:0,wrong:0};counts.set(row.cohort,c);}
    if(c.n===16)continue;
    c.n++;c.wrong+=Number(row.wrong);
  }
  return new Map(Array.from(counts,([cohort,c])=>[cohort,(2+c.wrong)/(4+c.n)]));
}

export function recoverable(group,pWrong){
  const head=group.byLineage.values().next().value;
  let other;
  for(const v of group.mass.keys())if(v!==head.claim){
    if(other!==undefined&&v!==other)return 0;
    other=v;
  }
  for(const v of group.rivals)if(v!==head.claim){
    if(other!==undefined&&v!==other)return 0;
    other=v;
  }
  if(other===undefined)return 0;
  const useful=v=>Number(group.rivals.has(v)&&group.byLineage.size>(group.mass.get(v)??0));
  return (1-pWrong)*useful(head.claim)+pWrong*useful(other);
}

export function selectRisk(groups,method,receipts,cutoff,n,seed) {
  const posterior=releasedRisk(receipts,cutoff), random=rng(seed);
  return groups.map(g=>{
    const head=g.byLineage.values().next().value;
    const p=posterior.get(head.cohort)??.5;
    return {g,score:method==='risk'?p:recoverable(g,p),tie:random()};
  }).sort((a,b)=>b.score-a.score||b.g.bound-a.g.bound||b.g.uncertainty-a.g.uncertainty||a.tie-b.tie)
    .slice(0,n).map(x=>x.g);
}
