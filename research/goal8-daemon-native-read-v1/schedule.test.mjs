import test from 'node:test';
import assert from 'node:assert/strict';
import {verifySearch} from './schedule.mjs';

test('requires a bounded view to serve the full historical offer count',()=>{
  const r={NativeBefore:{FlatAsOf:{Fallbacks:0},FixedExact:12,FixedRead:{
    Hits:288,Stores:1,Entries:720,Bytes:1_000_000,NativeBytes:2_000_000,BuildNS:1_000_000}},
    NativeAfter:{FixedExact:12}};
  verifySearch(r,1);
  for(const [key,value] of [['Hits',287],['Stores',2],['Bytes',4*1024*1024+1],['NativeBytes',32*1024*1024+1]]){
    const f=r.NativeBefore.FixedRead;
    const old=f[key];
    f[key]=value;
    assert.throws(()=>verifySearch(r,1),key);
    f[key]=old;
  }
  r.NativeAfter.FixedExact=11;
  assert.throws(()=>verifySearch(r,1));
});
