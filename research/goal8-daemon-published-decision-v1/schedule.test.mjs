import test from 'node:test';
import assert from 'node:assert/strict';

process.argv[4]='aligned';
const {contrast,verifySearch}=await import('./schedule.mjs');

test('keeps the measured interaction instead of adding single-arm gains',()=>{
  assert.deepEqual(contrast({stock:70,cut:60,decision:64,combined:53},x=>x),{
    cutAlone:-10,decisionAlone:-6,combined:-17,interaction:-1});
});

test('requires verified publication use independently of the durable receipt route',()=>{
  const r={NativeBefore:{FlatAsOf:{Fallbacks:0},FixedExact:12,
    CutReceipt:{Armed:1,Advances:100,Accepted:300,Durable:288},
    FixedRead:{Hits:288,Stores:1,Entries:720,Bytes:10,NativeBytes:10,BuildNS:10},
    DecisionPublication:{Binds:288,Fallback:0,Published:201,Revoked:0}},
    NativeAfter:{FixedExact:12},Offers:Array.from({length:288},()=>({Op:'audit',Code:200,Probe:null}))};
  verifySearch(r,3);
  r.NativeBefore.DecisionPublication.Binds=270;
  r.NativeBefore.DecisionPublication.Fallback=18;
  assert.throws(()=>verifySearch(r,3));
  r.NativeBefore.DecisionPublication.Binds=288;r.NativeBefore.DecisionPublication.Fallback=0;
  r.NativeBefore.CutReceipt.Durable=273;
  assert.throws(()=>verifySearch(r,3));
});
