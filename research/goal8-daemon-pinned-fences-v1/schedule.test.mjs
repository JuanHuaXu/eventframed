import assert from 'node:assert/strict';
import test from 'node:test';
import {compare,partition,verifySearch} from './schedule.mjs';

function fixture(){
  return [{ID:'audit-000',Offer:0,Done:10_000,Code:200},
    {ID:'audit-000',Invalid:false,JournalSpans:1,Writer:400,Stripe:200,Queue:100,Commit:500,
      Server:{Attempts:1,PinCalls:1,PinBuilds:0,PinLookup:200,PinScan:500,PinDecode:200,
        DecisionWait:300,DecisionBind:200,Search:2_000,Model:500,Rank:500,Receipt:3_000,Pack:500,
        Service:8_000,HTTP:9_000}}];
}

test('partitions a surviving request without double-counting children',()=>{
  const data=fixture();
  assert.equal(partition(...data).phase.residual,3_500);
  data[1].Writer=2_500;
  assert.throws(()=>partition(...data),/overlapping/);
  const bad=fixture();
  bad[1].ID='audit-001';
  assert.throws(()=>partition(...bad));
});

test('flags probe overhead without promoting a descriptive wait lead',()=>{
  const make=()=>({service:Object.fromEntries(['capture','recall','audit'].map(k=>[k,{late:2,p99NS:20e6}])),
    worker:{timely:100,failed:0},fences:{warmTail:{n:12,receiptGreater:9,decisionGreater:3,medians:{receiptWait:3e6,decisionWait:1e6}}}});
  const a=make(),b=make();
  assert.deepEqual([compare(a,b).nonHarm,compare(a,b).lead],[true,'receipt']);
  b.service.capture.late++;
  assert.deepEqual([compare(a,b).nonHarm,compare(a,b).lead],[false,'receipt']);
});

test('requires out-of-band completeness and no measurements after restart',()=>{
  const r={NativeBefore:{FlatAsOf:{Fallbacks:0},FixedExact:12,PhaseErrors:0,Phases:Array(288).fill(1),
    FixedRead:{Hits:288,Stores:1,Entries:720,Bytes:10,NativeBytes:10,BuildNS:10}},
    NativeAfter:{FixedExact:12,PhaseErrors:0},Offers:[{Probe:null}]};
  verifySearch(r,1);
  r.NativeAfter.Phases=[1];
  assert.throws(()=>verifySearch(r,1));
  delete r.NativeAfter.Phases;
  r.Offers[0].Probe={};
  assert.throws(()=>verifySearch(r,1),/in-band/);
});
