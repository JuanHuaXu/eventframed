import assert from 'node:assert/strict';
import {test} from 'node:test';
import {choose,groupsFor,replay} from './lanes.mjs';

const row=(scope,id,lineage,claim,rival,at=75)=>({scope,id,lineage,claim,rival,at,confidence:.75});
const lease={observed:10,expires:120};
const fixture={
 cutoff:100,
 leases:new Map([[1,lease],[2,lease],[3,{...lease,expires:100}],[4,{...lease,observed:101}],[5,lease]]),
 rows:[row(1,1,1,10,20),row(1,2,1,20,20),row(1,3,2,20,null),
  row(1,4,1,20,30,101),row(2,5,1,10,20),row(3,6,1,10,20),row(4,7,1,10,20),
  row(5,8,1,10,null),row(5,9,1,10,20,101)],
};

test('one as-of incumbent per lineage, exact leases and no future rivals',()=>{
 const g=groupsFor(fixture.rows,fixture.leases,100);
 assert.deepEqual(g.map(x=>[x.scope,x.byLineage.size,x.bound]),[[1,2,1],[2,1,0],[5,1,0]]);
 assert.equal(g[0].mass.get(10),1);
 assert.equal(g[0].rivals.has(30),false);
 assert.equal(g[2].rivals.size,0);
 const future=fixture.rows.map(r=>r.at>fixture.cutoff?{...r,claim:999,rival:999}:r);
 for(const m of ['random','uncertainty','minimax','lanes']){
  assert.deepEqual(replay(fixture,m,3,12,()=>20),replay({...fixture,rows:future},m,3,12,()=>20));
 }
});

test('protected slots prioritize single-lineage records without duplicate spend',()=>{
 const gs=Array.from({length:12},(_,i)=>({scope:i,single:i<4,bound:i<4?0:2,uncertainty:i/100}));
 const picks=choose(gs,'lanes',8,444);
 assert.equal(picks.length,8);
 assert(picks[0].single&&picks[4].single);
 assert.equal(new Set(picks.map(g=>g.scope)).size,8);
 assert.equal(choose(gs.filter(g=>!g.single),'lanes',8,444).length,8);
 assert.equal(choose(gs.filter(g=>g.single),'lanes',8,444).length,4);
});

test('absence cannot refute; unobserved correct values do not authorize replacement',()=>{
 const r=replay(fixture,'minimax',3,5,scope=>scope===2?null:20);
 assert.deepEqual(r,{lookups:3,absent:1,refutations:2,refutedScopes:2,corrected:1,emitted:[[1,20]]});
});
