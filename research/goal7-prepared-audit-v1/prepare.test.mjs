import assert from 'node:assert/strict';
import {test} from 'node:test';
import {episode,snapshot} from './prepare.mjs';

test('cutoff and snapshot changes invalidate, while private input copies stay immutable',()=>{
 const rows=[{scope:1,id:1,at:90,lineage:1,claim:2,rival:1,confidence:.6},
  {scope:2,id:2,at:101,lineage:1,claim:2,rival:1,confidence:.6}];
 const leases=new Map([[1,{observed:0,expires:200}],[2,{observed:0,expires:200}]]);
 const a=snapshot(rows,leases);
 rows[0].claim=1;
 const b=snapshot(rows,leases);
 leases.get(2).expires=100;
 const rounds=[{input:a,cutoff:100},{input:a,cutoff:100},{input:a,cutoff:101},{input:b,cutoff:101}];
 const read=ids=>new Map(ids.map(id=>[id,1]));
 const {builds:cached,...x}=episode(rounds,read,'cache','minimax',1,100);
 const {builds:rebuilt,...y}=episode(rounds,read,'rebuild','minimax',1,100);
 assert.equal(cached,3);
 assert.equal(rebuilt,4);
 assert.deepEqual(x,y);
 assert.deepEqual(x.emitted,[[1,1,100],[2,1,101]]);
});

test('a missing scope cannot be spent again or corrected',()=>{
 const input=snapshot([{scope:1,id:1,at:0,lineage:1,claim:2,rival:1,confidence:.6}],new Map([[1,{observed:0,expires:5}]]));
 const rounds=Array.from({length:3},()=>({input,cutoff:1}));
 const got=episode(rounds,()=>new Map(),'cache','lanes',1,0);
 assert.deepEqual(got,{builds:1,attempts:1,missing:1,refuted:0,corrected:0,emitted:[]});
});
