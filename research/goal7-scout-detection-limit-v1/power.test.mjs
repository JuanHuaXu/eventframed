import assert from 'node:assert/strict';
import test from 'node:test';
import {exact,fixedPower} from './power.mjs';

test('two postshift nonreturns cannot justify a 5 percent deterministic alarm',()=>{
  const x=fixedPower(2,.75,.20,.05);
  assert.equal(x.rejectAtMost,-1);
  assert.equal(x.deterministicPower,0);
  assert(Math.abs(x.boundaryProbability-.8)<1e-12);
  assert(Math.abs(x.randomizedPower-.512)<1e-12);
  assert.equal(fixedPower(3,.75,.20,.05).rejectAtMost,0);
});

test('both predictable policies conserve probability and stay within their request cap',()=>{
  for(const cap of [4,6,8])for(const policy of ['periodic','burst']){
    const x=exact({cap,shift:12,p0:.75,q:.20,endRate:.75,policy});
    assert(x.maxAttempts<=cap);
    assert(x.alarms<=.05+1e-12);
    assert(x.meanAttempts<=cap+1e-12);
    assert.equal(x.after,0);
  }
});

test('stationary runs are not confused with postchange alarms',()=>{
  const x=exact({cap:4,shift:6,p0:.75,q:.20,initialRate:.91,endRate:.20,policy:'periodic'});
  assert(Math.abs(x.meanPostAttempts-2)<1e-12);
  assert.equal(x.early,0);
  assert(x.after<.05);
});
