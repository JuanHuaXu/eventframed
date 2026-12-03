import assert from 'node:assert/strict';
import {test} from 'node:test';
import {independentTape,replay} from '../goal3-funded-independent-v1/run.mjs';
import {childForecasts,armNames} from './children.mjs';
import {constantCeiling} from './ceiling.mjs';

test('hindsight constant bound respects midpoint room and eligible issue count',()=>{
 assert.equal(constantCeiling([.5,.5],.25,4),.09375);
 assert.equal(constantCeiling([.5,-.5],.25,4),0);
 assert.equal(constantCeiling([],.25,4),0);
});

test('authorized split and predictions are release-as-of and bounded',()=>{
 let authorized=0;
 for(const policy of ['incumbent','fundedPrefix']){
  for(let seed=200;seed<216;seed++){
   const tape=independentTape(seed,'jittered','down-early','blocked'),full=childForecasts(tape,policy),stop=230;
   const normal=childForecasts(tape,policy,stop),ref=replay(tape,policy,stop,true);
   const hidden={...tape,ticks:tape.ticks.map(row=>({...row,score:[0,1],issue:!row.issue||row.issue.arrives<stop?row.issue:{...row.issue,a:1-row.issue.a,b:1-row.issue.b}}))};
   assert.deepEqual(normal,childForecasts(hidden,policy,stop));
   assert.deepEqual(normal.out.ordered,ref.forecasts);
   assert.equal(normal.split,ref.split);
   assert.equal(normal.direction,ref.direction);
   for(const arm of armNames){
    assert.deepEqual(normal.out[arm],full.out[arm].slice(0,stop));
    for(let t=0;t<stop;t++){
     const forecast=normal.out[arm][t],original=ref.forecasts[t];
     if(normal.split<0||t<normal.split)assert.deepEqual(forecast,original);
     assert(forecast.every(p=>p>=0&&p<=1));
     assert(Math.abs(forecast[0]+forecast[1]-original[0]-original[1])<1e-14);
    }
   }
   authorized+=Number(full.split>=0);
  }
 }
 assert(authorized>0);
});
