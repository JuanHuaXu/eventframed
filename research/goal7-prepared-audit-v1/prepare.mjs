import {choose, groupsFor} from '../goal7-witness-lanes-v1/lanes.mjs';

export function snapshot(rows, leases) {
  const pinnedRows=rows.map(r=>Object.freeze({...r}));
  const pinnedLeases=new Map(Array.from(leases,([id,lease])=>[id,Object.freeze({...lease})]));
  return Object.freeze({build:cutoff=>groupsFor(pinnedRows,pinnedLeases,cutoff)});
}

export function episode(rounds, read, mode, method, prefix, seed) {
  let cached=null,cacheCutoff=null,groups;
  const attempted=new Set();
  const out={builds:0,attempts:0,missing:0,refuted:0,corrected:0,emitted:[]};
  for(let t=0;t<rounds.length;t++){
    const {input,cutoff}=rounds[t];
    if(mode==='rebuild'||input!==cached||cutoff!==cacheCutoff){
      groups=input.build(cutoff);
      cached=input;
      cacheCutoff=cutoff;
      out.builds++;
    }
    const selected=choose(groups.filter(g=>!attempted.has(g.scope)),method,prefix,seed+t*17);
    const values=read(selected.map(g=>g.scope),cutoff);
    for(const group of selected){
      attempted.add(group.scope);
      out.attempts++;
      const value=values.get(group.scope);
      if(value===undefined){out.missing++;continue;}
      const refutes=group.byLineage.size-(group.mass.get(value)??0);
      if(refutes===0)continue;
      out.refuted++;
      if(group.rivals.has(value)){
        out.corrected++;
        out.emitted.push([group.scope,value,cutoff]);
      }
    }
  }
  return out;
}
