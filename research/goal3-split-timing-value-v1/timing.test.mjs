import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replay} from '../goal3-funded-independent-v1/run.mjs';
import {routes,timingTape} from './timing.mjs';

test('extension preserves short forecasts and reserved delivery adds no labels',()=>{
 for(const kind of ['legacy','jittered'])for(const world of ['down-early','up-late','common']){
  const seed=58139,reference=timingTape(seed,kind,world,'nonreturn','normal');
  for(const route of routes){
   const t=timingTape(seed,kind,world,'nonreturn',route);
   assert.equal(t.attempts,{normal:0,reserved:16,fast4:64,fast1:64}[route]);
   for(let i=0;i<t.ticks.length;i++){
    assert.deepEqual(t.ticks[i].score,reference.ticks[i].score);
    const a=t.ticks[i].issue,b=reference.ticks[i].issue;
    if(!b){assert.equal(a,undefined);continue;}
    assert.deepEqual([a.a,a.b],[b.a,b.b]);
    assert(a.arrives>i&&a.arrives<=b.arrives);
    if(!Number.isFinite(b.arrives))assert.equal(a.arrives,b.arrives);
   }
   for(const policy of ['incumbent','fundedPrefix']){
    const full=replay(t,policy,512,true),short=replay(t,policy,256,true);
    assert.equal(full.cost,short.cost);assert.equal(full.cost,256);
    assert.deepEqual(full.forecasts.slice(0,256),short.forecasts);
   }
  }
 }
});
