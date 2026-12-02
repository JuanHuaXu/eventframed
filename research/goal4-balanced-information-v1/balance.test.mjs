import assert from 'node:assert/strict';
import {test} from 'node:test';
import {schedules} from '../goal4-parity-audit-factorial-v1/run.mjs';
import {input} from '../goal4-triple-scout-v1/run.mjs';
import {replay as original} from '../goal4-triple-anchor-v1/replay.mjs';
import {balanced,replay} from './balance.mjs';

test('contrast discards a common offset and penalizes imbalance',()=>{
  for(const [n,p] of [[2,8],[5,5],[8,2],[10,4]]){
    assert.equal(balanced(n,p,n*.25,p*.25),0);
    assert(Math.abs(balanced(n,p,-n/8,p/8)-balanced(n,p,n/8,3*p/8))<1e-15);
    assert.equal(balanced(n,p,-n/8,p/8),-balanced(p,n,p/8,-n/8));
  }
  assert(balanced(5,5,-5/8,5/8)>balanced(2,8,-2/8,8/8));
  assert.equal(balanced(0,6,0,6),0);
  assert.equal(balanced(32,32,-32,32),.2);
});

test('unchanged arms replay exactly and candidates do not consult hidden labels',()=>{
  const seed=9153269,{data}=input(seed,'persistent','main-triple'), receipts=schedules(data,seed,true).routes[0];
  for(const arm of ['pair','scout','contrast','contrastGuard'])assert.deepEqual(replay(data,receipts,arm),original(data,receipts,arm));
  const stop=250,seen=new Set(receipts.slice(0,stop).flat());
  const mutated=data.map((x,i)=>seen.has(i)?x:{...x,y:1-x.y});
  for(const arm of ['balanced','balancedGuard']){
    const r=replay(data,receipts,arm,stop,true);
    assert.deepEqual(r,replay(mutated,receipts,arm,stop,true));
    assert(r.forecasts.every(p=>Number.isFinite(p)&&p>=0&&p<=1));
    assert.equal(r.labels,seen.size);
  }
});
