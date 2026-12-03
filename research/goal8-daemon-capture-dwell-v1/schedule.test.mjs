import assert from 'node:assert/strict';
import test from 'node:test';
import {compare,measure} from './schedule.mjs';

const row=(groups,windows,windowNS)=>({
  Offers:[{Probe:null}],
  NativeBefore:{CapturePhases:{Rows:null},Ownership:{Rows:null},Dwell:{Groups:groups,Windows:windows,WindowNS:windowNS}}
});
test('reconciles all timed rows at each durable group size',()=>{
  assert.equal(measure(row([0,240,0,0,180],12,25),1).groups,420);
  assert.throws(()=>measure(row([0,241,0,0,180],12,25),1),/every durable row/);
  assert.throws(()=>measure(row([0,240,0,0,180],0,0),1),/not exercised/);
  assert.throws(()=>measure(row([0,240,0,0,180],1,20),0));
});

const op=(p99NS,late=0)=>({p99NS,late});
const fixture=groups=>({dwell:{groups},worker:{timely:100,failed:0},freshNS:95e6,
  service:{capture:op(25e6),recall:op(50e6),audit:op(43e6,24)}});
test('fewer groups cannot excuse a foreground or worker regression',()=>{
  const control=fixture(500),dwell=fixture(430);
  dwell.service.audit=op(38e6,21);
  assert.equal(compare(control,dwell).relative,true);
  assert.equal(compare(control,dwell).absolute,false);
  dwell.service.capture=op(27e6);
  assert.equal(compare(control,dwell).relative,false);
  dwell.service.capture=op(25e6);
  dwell.worker.timely=94;
  assert.equal(compare(control,dwell).relative,false);
});
