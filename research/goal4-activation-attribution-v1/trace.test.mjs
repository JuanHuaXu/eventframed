import assert from 'node:assert/strict';
import {test} from 'node:test';
import {input} from '../goal4-triple-scout-v1/run.mjs';
import {schedules} from '../goal4-parity-audit-factorial-v1/run.mjs';
import {replay as previous} from '../goal4-balanced-information-v1/balance.mjs';
import {replay,trueMaskIndex} from './trace.mjs';

test('observer has no effect and unknown outcomes do not affect a prefix',()=>{
 const seed=93219,{data}=input(seed,'persistent','main-triple'),s=schedules(data,seed,true).routes[0],stop=290;
 const target=trueMaskIndex(seed);
 assert.deepEqual(replay(data,s,'balancedGuard'),previous(data,s,'balancedGuard'));
 for(const arm of ['balancedGuard','supportGuard']){
  const plain=replay(data,s,arm,stop), seen=new Set(s.slice(0,stop).flat());
  const diagnostic=replay(data,s,arm,stop,true,target);
  const changed=data.map((r,i)=>seen.has(i)?r:{...r,y:1-r.y});
  assert.deepEqual(diagnostic,replay(changed,s,arm,stop,true,target));
  assert.deepEqual(diagnostic.forecasts,plain.forecasts);
  assert.equal(diagnostic.labels,seen.size);
  assert(diagnostic.diagnostic.every(d=>d.oracle>=0&&d.oracle<=1));
 }
});

test('oracle mask tracks the simulator rotation on held-out generated issues',()=>{
 const {data,change}=input(511139,'independent','main-triple');
 const masks=[];
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++)masks.push((1<<i)|(1<<j)|(1<<k));
 const mask=masks[trueMaskIndex(511139)],after=data.slice(change);
 const hits=after.filter(r=>r.y===(r.features&mask).toString(2).replaceAll('0','').length%2).length;
 assert(hits/after.length>.7);
});
