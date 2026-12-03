import assert from 'node:assert/strict';
import test from 'node:test';
import {compare,seeds,tick,verifySearch} from './schedule.mjs';

function wave(auditP99=18e6){
  return {service:{audit:{late:0,p99NS:auditP99},recall:{late:0,p99NS:25e6},
    capture:{late:0,p99NS:20e6}},freshNS:75e6,worker:{timely:100,failed:0}};
}

test('paired arms use the same offer clock',()=>{
  for(const seed of seeds)for(const op of ['capture','recall','audit','rotate'])
    for(let block=0;block<4;block++)for(let j=0;j<12;j++){
      assert.equal(tick(seed,block,j,op,0),tick(seed,block,j,op,1));
      assert.equal(tick(seed,block,j,op,2),tick(seed,block,j,op,3));
    }
});

test('historical p99 benefit cannot hide misses or lost audit capacity',()=>{
  const baseline=wave(),candidate=wave(16e6);
  assert.equal(compare(baseline,candidate).relative,true);
  candidate.worker.timely=94;
  assert.equal(compare(baseline,candidate).relative,false);
  candidate.worker.timely=95;
  candidate.service.audit.late=1;
  const verdict=compare(baseline,candidate);
  assert.equal(verdict.relative,false);
  assert.equal(verdict.absolute,false);
});

test('cache requires real hits, bounded storage and oracle parity on reopen',()=>{
  const r={NativeBefore:{FlatAsOf:{Fallbacks:0},FixedExact:12,
    FixedRead:{Hits:1,Searches:287,Entries:1,Bytes:100}},NativeAfter:{FixedExact:12}};
  verifySearch(r,1);
  r.NativeAfter.FixedExact--;
  assert.throws(()=>verifySearch(r,1));
  r.NativeAfter.FixedExact++;
  r.NativeBefore.FixedRead.Entries=33;
  assert.throws(()=>verifySearch(r,1));
});
