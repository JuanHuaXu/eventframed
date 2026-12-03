import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture,routes} from './fixtures.mjs';
import {replay} from '../goal4-incumbent-shrink-v1/shrink.mjs';

test('late route only delays chosen receipts, never adds or drops them',()=>{
 for(const family of ['abrupt','gated','gradual','weak-abrupt']){
  const {data}=fixture(337191,'persistent','main-triple',family),r=routes(data,337191);
  const ids=s=>s.flat().sort((a,b)=>a-b);
  assert.deepEqual(ids(r.selected),ids(r.late));
  for(const s of Object.values(r)){
   const issued=ids(s);
   assert.equal(issued.length,new Set(issued).size);
   s.forEach((due,t)=>due.forEach(issue=>assert(issue%4===0&&t-issue>=1&&t-issue<=32)));
  }
  r.late.forEach((due,t)=>due.forEach(issue=>assert(t-issue>=24)));
  assert.notDeepEqual(r.late,r.selected);
 }
});

test('past forecasts do not depend on unavailable late outcomes',()=>{
 const {data}=fixture(96116,'independent','triple-main','gradual');
 const {late}=routes(data,96116),stop=270,seen=new Set(late.slice(0,stop).flat());
 const r=replay(data,late,'fixedCap',stop,true);
 assert.equal(r.labels,seen.size);
 assert.deepEqual(r,replay(data.map((d,i)=>seen.has(i)?d:{...d,y:1-d.y}),late,'fixedCap',stop,true));
});
