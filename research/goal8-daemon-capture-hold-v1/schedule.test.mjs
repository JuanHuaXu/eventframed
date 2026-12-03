import assert from 'node:assert/strict';
import test from 'node:test';
import {split} from './schedule.mjs';

const w={Acquired:100,Released:200};
const record={Count:4,New:3,Stamps:[101,110,118,130,140,150,180,185,190,197,152,155,170,172,178]};
test('partitions the event hold without adding nested WAL or checkpoint time',()=>{
  const r=split(w,record);
  const length=xs=>xs.reduce((a,x)=>a+x.interval[1]-x.interval[0],0);
  assert.equal(length(r.phases),100);
  assert.equal(length(r.nested),26);
  assert.deepEqual(r.phases.find(p=>p.key==='nativeStorage').interval,[150,180]);
  assert.deepEqual(r.phases.find(p=>p.key==='storePublication').interval,[190,200]);
  assert.equal(r.rows,3);
});
test('does not fabricate a commit for a duplicate-only group',()=>{
  const Stamps=Array(15).fill(0);
  Stamps[0]=101;Stamps[9]=199;
  assert.deepEqual(split(w,{Count:3,New:0,Stamps}),
    {phases:[{key:'noTransaction',interval:[100,200]}],nested:[],rows:0});
});
test('rejects incomplete holds or storage timings outside their parent',()=>{
  const bad=(i,stamp)=>({...record,Stamps:record.Stamps.map((s,j)=>i===j?stamp:s)});
  assert.throws(()=>split(w,bad(6,0)),/transaction phase/);
  assert.throws(()=>split(w,bad(11,182)),/WAL outside/);
  assert.throws(()=>split(w,bad(14,182)),/checkpoint outside/);
  assert.throws(()=>split(w,bad(9,201)),/event hold/);
});
