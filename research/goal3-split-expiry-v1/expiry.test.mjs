import assert from 'node:assert/strict';
import {test} from 'node:test';
import {timingTape} from '../goal3-split-timing-value-v1/timing.mjs';
import {children,gain,scorer} from './expiry.mjs';

test('later scores and unreleased observations do not affect authorizations or forecasts',()=>{
 let found=0;
 for(let seed=100;seed<110;seed++){
  const t=timingTape(seed,'jittered','up-early','ordinary','normal'),stop=238;
  const actual=children(t,'incumbent',stop);
  const hidden={...t,ticks:t.ticks.map(row=>({...row,score:[0,1],issue:!row.issue||row.issue.arrives<stop?row.issue:
   {...row.issue,a:1-row.issue.a,b:1-row.issue.b}}))};
  assert.deepEqual(actual,children(hidden,'incumbent',stop));
  const full=children(t,'incumbent');
  assert.deepEqual(full.frames.slice(0,stop),actual.frames);
  const swapped={...t,ticks:scorer(seed,'jittered','up-early',t,'reverse').map((o,i)=>({...t.ticks[i],score:o.y}))};
  assert.deepEqual(full,children(swapped,'incumbent'));
  if(full.split>=0)found++;
  for(const f of full.frames.slice(414))assert.deepEqual(f.lease128,f.pooled);
 }
 assert(found>0);
});

test('expected Brier difference equals a Bernoulli outcome average',()=>{
 const p=[.6,.3],q=[.55,.35],b=[.45,.45];
 let expected=0;
 for(const x of [0,1])for(const y of [0,1])expected+=
  (x?p[0]:1-p[0])*(y?p[1]:1-p[1])*gain(q,b,[x,y]);
 assert(Math.abs(expected-gain(q,b,p))<1e-14);
});
