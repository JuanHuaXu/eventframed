import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture} from '../goal4-cap-transfer-v1/fixtures.mjs';
import {replay} from '../goal4-context-interaction-v1/interact.mjs';
import {reservationMask,routes} from './routes.mjs';

test('attempt cap depends on offered slots, no extra labels or premature releases',()=>{
 const seed=87019,{data}=fixture(seed,'independent','main-triple','gated'),r=routes(data,seed);
 const reserve=reservationMask(data.length,seed),times=s=>new Map(s.flatMap((xs,t)=>xs.map(i=>[i,t])));
 for(let i=0;i+32<data.length;i+=32)assert.equal(reserve.slice(i,i+32).reduce((a,b)=>a+b),1);
 assert.equal(r.reserved.attempts,15);
 assert.equal(r.all.attempts,120);
 const late=times(r.late.schedule);
 for(const name of ['all','reserved']){
  const z=times(r[name].schedule);
  assert.equal(z.size,late.size);
  for(const [issue,t] of late)assert.equal(z.get(issue),name==='all'||reserve[issue]?issue+4:t);
 }
 assert.equal(r.all.accelerated,late.size);
 assert(r.reserved.accelerated<r.reserved.attempts);
});

test('unavailable labels cannot influence an accelerated forecast prefix',()=>{
 const seed=91573,{data}=fixture(seed,'persistent','triple-main','abrupt'),s=routes(data,seed).reserved.schedule,stop=293;
 const seen=new Set(s.slice(0,stop).flat());
 const actual=replay(data,s,'fixedCap',stop);
 assert.equal(actual.labels,seen.size);
 assert.deepEqual(actual,replay(data.map((d,i)=>seen.has(i)?d:{...d,y:1-d.y}),s,'fixedCap',stop));
});
