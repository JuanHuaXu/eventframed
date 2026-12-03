import assert from 'node:assert/strict';
import test from 'node:test';
import {seeds,suffix,tick,measure} from './schedule.mjs';
import {seeds as earlierSeeds} from '../goal8-daemon-capture-dwell-v1/schedule.mjs';

test('matches every offer between policies and uses fresh seeds',()=>{
  assert.ok(seeds.every(seed=>!earlierSeeds.includes(seed)));
  assert.equal(suffix.filter(k=>k.includes('selective')).length,2);
  for(const seed of seeds)for(let b=0;b<4;b++)for(const [op,n] of Object.entries({
    capture:240,recall:600,audit:72,rotate:10
  }))for(let j=0;j<n;j++){
    assert.equal(tick(seed,b,j,op,0),tick(seed,b,j,op,1));
    assert.equal(tick(seed,b,j,op,2),tick(seed,b,j,op,3));
    assert.ok([0,2].every(k=>tick(seed,b,j,op,k)>=0&&tick(seed,b,j,op,k)<6000));
  }
});
test('rejects unexercised policy or hidden trace overhead',()=>{
  const r={Offers:[{Probe:null}],NativeBefore:{
    CapturePhases:{Rows:null},Ownership:{Rows:null},Dwell:{Groups:[0,960,0,0,0],Windows:0,WindowNS:0}
  }};
  assert.throws(()=>measure(r,1),/not exercised/);
  r.Offers[0].Probe={};
  assert.throws(()=>measure(r,1),/unexpected serving trace/);
});
