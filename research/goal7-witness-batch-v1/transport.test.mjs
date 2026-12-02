import assert from 'node:assert/strict';
import {test} from 'node:test';
import {authority} from './transport.mjs';

test('exact known, pending, expired and missing scopes agree at every cutoff',()=>{
 const a=authority([[1,0,9,11],[2,22,10,20],[4,44,0,10],[9,99,11,12]]);
 try{
  for(const cutoff of [8,9,10,11,12,19,20]) {
   const scopes=[9,3,1,2,4];
   const r=a.batch(scopes,cutoff);
   assert.deepEqual(scopes.map(s=>r.get(s)??null),scopes.map(s=>a.point(s,cutoff)));
   assert(r.size<=scopes.length);
  }
 }finally{a.close();}
});

test('empty and malformed request sizes do not produce extra authority',()=>{
 const a=authority([[1,2,0,20]]);
 try{
  assert.equal(a.batch([],10).size,0);
  assert.throws(()=>a.batch([1,1],10),/invalid witness batch/);
  assert.throws(()=>a.batch(Array.from({length:25},(_,i)=>i),10),/invalid witness batch/);
 }finally{a.close();}
});
