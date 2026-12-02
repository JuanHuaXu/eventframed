import assert from 'node:assert/strict';
import {test} from 'node:test';
import {recoverable,releasedRisk,selectRisk} from './risk.mjs';

test('delayed, duplicated and non-independent evidence does not raise cohort risk',()=>{
 const receipts=[{id:1,cohort:0,released:9,wrong:true,independent:true},
  {id:1,cohort:0,released:9,wrong:true,independent:true},
  {id:2,cohort:0,released:10,wrong:true,independent:false},
  {id:3,cohort:0,released:11,wrong:true,independent:true}];
 assert.equal(releasedRisk(receipts,10).get(0),.6);
 const future=receipts.map(r=>r.released>10?{...r,wrong:false}:r);
 assert.deepEqual(releasedRisk(receipts,10),releasedRisk(future,10));
 assert.equal(releasedRisk(receipts,11).get(0),4/6);
 assert.equal(releasedRisk(Array.from({length:20},(_,id)=>({id,cohort:1,released:id,wrong:id>=4,independent:true})),30).get(1),18/20);
});

test('only rival-supported refutations have value and rank differently from risk alone',()=>{
 const group=(scope,cohort,rival)=>({scope,byLineage:new Map([[1,{cohort,claim:10}]]),
  mass:new Map([[10,1]]),rivals:new Set(rival),bound:0,uncertainty:0});
 const a=group(1,0,[10]),b=group(2,1,[20]);
 const train=[{id:1,cohort:0,released:0,wrong:true,independent:true}];
 assert.equal(recoverable(a,.95),0);
 assert.equal(recoverable(b,.3),.3);
 assert.equal(selectRisk([a,b],'risk',train,1,1,4)[0].scope,1);
 assert.equal(selectRisk([a,b],'expected',train,1,1,4)[0].scope,2);
});
