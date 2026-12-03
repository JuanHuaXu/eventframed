import assert from 'node:assert/strict';
import {test} from 'node:test';
import {phase} from './score.mjs';
test('reports the first boundary loss, not an absent upstream stage after recovery',()=>{
  const caps={NominationN:40,RankedN:20,PackedN:5};
  assert.equal(phase({...caps,Nomination:0,Ranked:0,Packed:0}),'nomination');
  assert.equal(phase({...caps,Nomination:2,Ranked:0,Packed:0}),'rank');
  assert.equal(phase({...caps,Nomination:2,Ranked:4,Packed:0}),'pack');
  assert.equal(phase({...caps,Nomination:2,Ranked:4,Packed:5}),'retained');
  assert.throws(()=>phase({...caps,Nomination:0,Ranked:4,Packed:5}));
});
