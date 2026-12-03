import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture,routes} from '../goal4-cap-transfer-v1/fixtures.mjs';
import {replay as previous} from '../goal4-incumbent-shrink-v1/shrink.mjs';
import {replay} from './interact.mjs';

test('two-head interventions are bounded and cannot learn from unreleased labels',()=>{
 const seed=417723,{data}=fixture(seed,'persistent','main-triple','gated'),s=routes(data,seed).late,stop=370;
 const baseline=replay(data,s,'pair',stop),fixed=replay(data,s,'fixedCap',stop,true);
 assert.deepEqual(fixed,previous(data,s,'fixedCap',stop,true));
 const seen=new Set(s.slice(0,stop).flat()),changed=data.map((d,i)=>seen.has(i)?d:{...d,y:1-d.y});
 for(const arm of ['twoTriple','tripleQuad']){
  const x=replay(data,s,arm,stop,true);
  assert.equal(x.labels,seen.size);
  assert(x.bytes<=16384);
  assert.deepEqual(x,replay(changed,s,arm,stop,true));
  assert(x.forecasts.every((q,t)=>q>=0&&q<=1&&Math.abs(q-baseline.forecasts[t])<=.0800000001));
  assert(x.forecasts.some((q,t)=>q!==fixed.forecasts[t]));
 }
});
