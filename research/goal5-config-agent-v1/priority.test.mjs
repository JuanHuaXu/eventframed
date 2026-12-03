import assert from 'node:assert/strict';
import {test} from 'node:test';
import {allocate} from './priority.mjs';

test('targeting uses registered flag changes, not old parser failures',()=>{
  const tasks=Array.from({length:12},(_,i)=>({
    ID:'Q'+i,Args:i<6?[i%2?'--added':'-added=true']:['--known','x']
  }));
  const old=Object.fromEntries(tasks.map((q,i)=>[q.ID,i<6?'accept':'reject']));
  const plan=allocate(tasks,old,['known'],['known','added']);
  for(const ids of Object.values(plan))assert.equal(new Set(ids).size,5);
  assert.ok(plan.targeted.every(id=>Number(id.slice(1))<6));
  assert.ok(plan.uncertainty.every(id=>Number(id.slice(1))>=6));
  assert.deepEqual(plan,allocate(tasks,old,['known'],['known','added']));
});
