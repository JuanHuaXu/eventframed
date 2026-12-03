import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evaluate,fit,lag} from './design.mjs';

test('cost charges skipped checks, detection delay, and a missed marked result',()=>{
  assert.equal(evaluate([12,24,56],[0,12,18]),(3+1+2.5)/3);
  assert.equal(evaluate([12,24,56],[57]),Infinity);
});
test('forecast optimization includes the phased timer and uses common endpoints',()=>{
  for(const {timer,forecast} of fit()){
    assert.ok(forecast.cost<=timer.cost);
    for(const p of [timer,forecast])assert.equal(p.slots.at(-1),56);
  }
});
test('the hidden shift changes completion time, not mark or issue context',()=>{
  for(let i=0;i<64;i++){
    const s=lag(0xcfa0b34d,i,i%2),d=lag(0xcfa0b34d,i,i%2,true);
    assert.ok(s===0?d===0:d-s>=7&&d-s<=10);
  }
});
