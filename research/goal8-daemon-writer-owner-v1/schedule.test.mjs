import assert from 'node:assert/strict';
import test from 'node:test';
import {capturePhases,classify} from './schedule.mjs';

const span=(Kind,Asked,Acquired,Released)=>({Kind,Asked,Acquired,Released});
test('separates exclusive ownership, pending overlap and post-release time',()=>{
  const x=classify([10,100],
    [span('capture',8,15,35),span('maintenance',30,45,65)],
    [span('receipt-shared',0,9,15),span('receipt-shared',35,35,41),span('receipt-shared',37,37,40)]);
  assert.deepEqual(x,{wall:90,covered:40,uncovered:50,pending:20,pendingWithShared:11,
    capture:20,maintenance:20,ownerCount:2,between:35,ownerAtStart:false});
});
test('clips ownership to the reader interval and handles unassigned time',()=>{
  const x=classify([12,18],[span('capture',0,3,48)],[]);
  assert.equal(x.covered,6);
  assert.equal(x.ownerAtStart,true);
  assert.equal(x.between,0);
  const y=classify([18,20],[span('capture',0,3,18)],[]);
  assert.equal(y.covered,0);
  assert.equal(y.between,null);
  assert.equal(y.uncovered,2);
  assert.throws(()=>classify([20,18],[],[]));
});
test('attributes nested event-lock waiting only within the matching Capture',()=>{
  const event=[span('capture',12,20,29),span('capture',38,40,45)];
  const writer=[span('capture',0,5,30),span('maintenance',30,31,34),span('capture',34,36,46)];
  assert.deepEqual(capturePhases(event,writer),{pending:[[12,20],[38,40]],held:[[20,29],[40,45]]});
  assert.throws(()=>capturePhases([event[0],span('capture',28,40,50)],writer),/uniquely pair/);
});
