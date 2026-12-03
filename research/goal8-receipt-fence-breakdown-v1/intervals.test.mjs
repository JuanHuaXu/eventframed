import test from 'node:test';
import assert from 'node:assert/strict';
import {partitionWait} from './intervals.mjs';

const h=(kind,start,end)=>({kind,start,end});
test('clips each holder and unions parallel readers without double counting',()=>{
  assert.deepEqual(partitionWait(2,30,[
    h('capture',0,4),h('reader',5,13),h('reader',6,8),
    h('reader',10,18),h('backup',20,35),
  ]),{capture:2,backup:10,reader:13,uncovered:3});
});
test('adjacent endpoints are not overlapping holds',()=>{
  assert.deepEqual(partitionWait(4,15,[h('capture',4,9),h('reader',9,9),
    h('backup',9,15)]),{capture:5,backup:6,reader:0,uncovered:0});
});
test('rejects contradictory writer ownership and inverted windows',()=>{
  assert.throws(()=>partitionWait(0,10,[h('capture',1,6),h('reader',2,3)]));
  assert.throws(()=>partitionWait(0,10,[h('capture',1,6),h('backup',5,7)]));
  assert.throws(()=>partitionWait(0,10,[h('reader',5,4)]));
  assert.throws(()=>partitionWait(11,10,[]));
});
