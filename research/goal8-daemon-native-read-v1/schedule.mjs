import assert from 'node:assert/strict';
export * from '../goal8-daemon-fixed-read-v1/schedule.mjs';
export const seeds=[60421837,90270184];
export function verifySearch(r,k){
  const before=r.NativeBefore,f=before.FixedRead;
  assert.equal(before.FlatAsOf.Fallbacks,0);
  if(k%2){
    assert.ok(f.Hits>=288&&f.Stores===1,JSON.stringify(f));
    assert.ok(f.Entries===720&&f.Bytes>0&&f.Bytes<=4*1024*1024);
    assert.ok(f.NativeBytes>0&&f.NativeBytes<=32*1024*1024&&f.BuildNS>0);
    assert.equal(before.FixedExact,12);
    assert.equal(r.NativeAfter.FixedExact,12);
  }else{
    assert.ok(before.FlatAsOf.Filtered>=288);
    assert.ok(Object.values(f).every(x=>x===0));
  }
}
