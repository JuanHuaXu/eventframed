import assert from 'node:assert/strict';
import test from 'node:test';
import {seeds,summarize,tick} from './schedule.mjs';
import {tick as shifted} from '../goal6-daemon-audit-unphased-v1/schedule.mjs';

test('isolates phase changes and matches the prior fully shifted schedule',()=>{
  for(const seed of seeds)for(let block=0;block<4;block++)for(const [op,count] of Object.entries({
    capture:240,recall:600,audit:72,rotate:10
  }))for(let j=0;j<count;j++){
    const [aligned,other,history,both]=[0,1,2,3].map(k=>tick(seed,block,j,op,k));
    assert.ok([aligned,other,history,both].every(n=>Number.isInteger(n)&&n>=0&&n<6000));
    assert.equal(both,shifted(seed,block,j,op));
    assert.equal(op==='audit'?other:history,aligned);
    assert.equal(op==='audit'?history:other,both);
  }
});
test('reports signed effects and their interaction separately',()=>{
  const lane=late=>({late,p99NS:late*10});
  const row=late=>({freshNS:50e6,service:{capture:lane(0),recall:lane(0),audit:lane(late)}});
  const buckets={aligned:80,other:75,history:9,both:5};
  const w=Object.fromEntries(Object.entries(buckets).map(([k,n])=>[k,row(n)]));
  const z=summarize({1:w});
  assert.deepEqual(z.effects[1].misses,{
    historyWithOtherAligned:71,historyWithOtherShifted:70,otherWithHistoryAligned:5,
    otherWithHistoryShifted:4,interaction:-1
  });
  assert.equal(z.historyDominates,true);
  assert.equal(z.effects[1].absolute.both,false);
});
