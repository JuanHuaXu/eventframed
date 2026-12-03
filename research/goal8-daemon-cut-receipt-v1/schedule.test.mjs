import test from 'node:test';
import assert from 'node:assert/strict';
import {verifySearch,tick,seeds} from './schedule.mjs';

test('requires matched clocks for stock and cut guards',()=>{
  for(const seed of seeds)for(let b=0;b<4;b++)for(let j=0;j<19;j++)
    for(const op of ['capture','recall','audit','rotate']){
      assert.equal(tick(seed,b,j,op,0),tick(seed,b,j,op,1));
      assert.equal(tick(seed,b,j,op,2),tick(seed,b,j,op,3));
    }
});

test('requires successful durable inserts, not just guard entries',()=>{
  const r={NativeBefore:{FlatAsOf:{Fallbacks:0},FixedExact:12,
    CutReceipt:{Armed:1,Advances:50,Accepted:300,Durable:288},
    FixedRead:{Hits:288,Stores:1,Entries:720,Bytes:10,NativeBytes:10,BuildNS:10}},
    NativeAfter:{FixedExact:12},Offers:Array.from({length:288},()=>({Op:'audit',Code:200,Probe:null}))};
  verifySearch(r,1);
  r.NativeBefore.CutReceipt.Durable=273;
  assert.throws(()=>verifySearch(r,1));
  r.NativeBefore.CutReceipt.Durable=289;
  assert.throws(()=>verifySearch(r,1));
  Object.assign(r.NativeBefore.CutReceipt,{Armed:0,Advances:0,Accepted:0,Durable:0});
  verifySearch(r,0);
});
