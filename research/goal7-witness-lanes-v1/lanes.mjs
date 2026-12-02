import assert from 'node:assert/strict';

export function rng(seed) {
  let x = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad) || 1;
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return (x >>> 0) / 2 ** 32;
  };
}

export function eligible(lease, cutoff) {
  return lease !== undefined && lease.observed <= cutoff && cutoff < lease.expires;
}

export function groupsFor(rows, leases, cutoff) {
  const groups = new Map();
  for (const row of rows) {
    if (row.at > cutoff || !eligible(leases.get(row.scope), cutoff)) continue;
    if (!groups.has(row.scope)) groups.set(row.scope, {scope: row.scope, byLineage: new Map(), rivals: new Set()});
    const g = groups.get(row.scope);
    const incumbent = g.byLineage.get(row.lineage);
    if (!incumbent || row.at > incumbent.at || row.at === incumbent.at && row.id < incumbent.id) {
      g.byLineage.set(row.lineage, row);
    }
    if (row.rival !== null) g.rivals.add(row.rival);
  }
  for (const g of groups.values()) {
    g.mass = new Map();
    g.uncertainty = 0;
    for (const r of g.byLineage.values()) {
      g.mass.set(r.claim, (g.mass.get(r.claim) ?? 0) + 1);
      g.uncertainty = Math.max(g.uncertainty, 1-r.confidence);
    }
    g.bound = g.byLineage.size - Math.max(...g.mass.values());
    g.single = g.byLineage.size === 1;
  }
  return [...groups.values()];
}

function shuffle(xs, next, n=xs.length) {
  for (let i=0;i<Math.min(n,xs.length);i++) {
    const j=i+Math.floor(next()*(xs.length-i));
    [xs[i],xs[j]]=[xs[j],xs[i]];
  }
  return xs;
}

export function choose(groups, method, n, seed) {
  const byRisk=(a,b)=>b.uncertainty-a.uncertainty || a.scope-b.scope;
  const byBound=(a,b)=>b.bound-a.bound || byRisk(a,b);
  if (method === 'random') return shuffle(groups.slice(),rng(seed),n).slice(0,n);
  if (method === 'uncertainty') return groups.slice().sort(byRisk).slice(0,n);
  if (method === 'minimax') return groups.slice().sort(byBound).slice(0,n);
  assert.equal(method,'lanes');
  const consensus=shuffle(groups.filter(g=>g.single),rng(seed),Math.ceil(n/4));
  const ranked=groups.slice().sort(byBound), used=new Set(), out=[];
  let a=0,b=0;
  while(out.length<n&&used.size<groups.length){
    let selected;
    if(out.length%4===0) {
      while(a<consensus.length&&used.has(consensus[a].scope))a++;
      selected=consensus[a++];
    }
    if(!selected){
      while(b<ranked.length&&used.has(ranked[b].scope))b++;
      selected=ranked[b++];
    }
    assert(selected&&!used.has(selected.scope));
    used.add(selected.scope);
    out.push(selected);
  }
  return out;
}

export function replay(fixture, method, n, seed, read) {
  const gs=groupsFor(fixture.rows,fixture.leases,fixture.cutoff);
  const out={lookups:0,absent:0,refutations:0,refutedScopes:0,corrected:0,emitted:[]};
  for(const g of choose(gs,method,n,seed)){
    out.lookups++;
    const v=read(g.scope,fixture.cutoff);
    if(v===null){out.absent++;continue;}
    const refuted=g.byLineage.size-(g.mass.get(v)??0);
    assert(refuted>=g.bound);
    out.refutations+=refuted;
    out.refutedScopes+=Number(refuted>0);
    if(refuted>0&&g.rivals.has(v)){
      out.corrected++;
      out.emitted.push([g.scope,v]);
    }
  }
  return out;
}
