import assert from 'node:assert/strict';
import {test} from 'node:test';
import {episode,support} from './rank.mjs';
import {recoverable} from '../goal7-released-risk-v1/risk.mjs';

test('compiled score equals the neutral binary rule across masses and rival supports',()=>{
 for(let a=1;a<4;a++)for(let b=0;b<4;b++)for(let bits=0;bits<8;bits++){
  const group={byLineage:new Map(Array.from({length:a+b},(_,i)=>[i,{claim:i<a?10:20}])),
   mass:new Map(b?[[10,a],[20,b]]:[[10,a]]),
   rivals:new Set([10,20,30].filter((_,i)=>bits&(1<<i)))};
  assert.equal(support(group),2*recoverable(group,.5));
 }
});

test('one lookup per scope, no correction from unrepresented truth, and cutoff-safe rivals',()=>{
 const f={cutoff:5,leases:new Map([[1,{observed:0,expires:9}],[2,{observed:0,expires:9}]]),rows:[
  {scope:1,id:1,lineage:1,at:2,claim:10,rival:20,confidence:.8},
  {scope:1,id:2,lineage:2,at:6,claim:10,rival:30,confidence:.9},
  {scope:2,id:3,lineage:1,at:2,claim:20,rival:30,confidence:.8},
 ]};
 const read=ids=>new Map(ids.map(id=>[id,30]));
 for(const mode of ['support','random','uncertainty','minimax']){
  assert.deepEqual(episode(f,read,mode,1,51),{lookups:2,missing:0,refuted:2,corrected:1,emitted:[[2,30]]});
 }
});
