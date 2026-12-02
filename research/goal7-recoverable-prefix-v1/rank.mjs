import {choose,groupsFor} from '../goal7-witness-lanes-v1/lanes.mjs';

export function support(group) {
  const head=group.byLineage.values().next().value.claim;
  let other;
  for(const values of [group.mass.keys(),group.rivals])for(const v of values){
    if(v===head)continue;
    if(other!==undefined&&other!==v)return 0;
    other=v;
  }
  if(other===undefined)return 0;
  const executable=v=>Number(group.rivals.has(v)&&group.byLineage.size>(group.mass.get(v)??0));
  return executable(head)+executable(other);
}

export function episode(f,read,method,prefix,seed) {
  let groups=groupsFor(f.rows,f.leases,f.cutoff);
  if(method==='support'){
    const bins=[[],[],[]];
    for(const g of groups)bins[support(g)].push(g);
    groups=[];
    for(let i=2;i>=0;i--)groups.push(...choose(bins[i],'minimax',bins[i].length,seed));
  }else groups=choose(groups,method,method==='random'?4*prefix:groups.length,seed);
  const out={lookups:0,missing:0,refuted:0,corrected:0,emitted:[]};
  for(let t=0;t<4;t++){
    const selected=groups.splice(0,prefix);
    const result=read(selected.map(g=>g.scope),f.cutoff);
    for(const g of selected){
      const v=result.get(g.scope);
      out.lookups++;
      if(v===undefined){out.missing++;continue;}
      const contradicted=g.byLineage.size>(g.mass.get(v)??0);
      out.refuted+=Number(contradicted);
      if(contradicted&&g.rivals.has(v)){
        out.corrected++;
        out.emitted.push([g.scope,v]);
      }
    }
  }
  return out;
}
