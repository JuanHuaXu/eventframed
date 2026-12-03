import assert from 'node:assert/strict';
import {test} from 'node:test';
import {reason} from './classify.mjs';
const probe=(ReadStart,ReadEnd,Found)=>({ReadStart,ReadEnd,Found});
test('deadline is inclusive and a late unlock is distinct from a straddling one',()=>{
  assert.equal(reason([61,62],[],60),'storageNotVisible');
  assert.equal(reason([59,61],[],60),'unresolved');
  assert.equal(reason([59,60],[],60),'noTimelySuccessfulLookup');
});
test('distinguishes late acknowledgment from a lookup spanning the deadline',()=>{
  assert.equal(reason([45,46],[probe(59,60,true)],60),'ackAfterRead');
  assert.equal(reason([45,46],[probe(59,61,true)],60),'unresolved');
  assert.equal(reason([45,46],[probe(43,45,false),probe(61,62,true)],60),'noTimelySuccessfulLookup');
});
