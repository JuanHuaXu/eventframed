import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compare} from './score.mjs';
test('packet identities and target retention are separately compared',()=>{
  const r={Query:0,Canonical:false,Frontier:'a',Packet:'b',Packed:'c',Receipt:'d',Target:true};
  assert.deepEqual(compare([r],[{...r,Packet:'x',Packed:'y'}]),
    {pairs:1,equal:{Frontier:1,Packet:0,Packed:0,Receipt:1,Target:1},targets:[1,1]});
  assert.throws(()=>compare([r],[{...r,Query:1}]));
});
