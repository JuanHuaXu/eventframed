import assert from 'node:assert/strict';
import {test} from 'node:test';
import {attribute} from './score.mjs';
const h=(Owner,Acquired,Released,Read=false)=>({Owner,Acquired,Released,Read});
test('the wait is partitioned without double-counting concurrent readers',()=>{
  assert.deepEqual(attribute({Asked:1,Acquired:10},[
    h('capture',0,4),h('journal',5,7,true),h('snapshot',6,8,true),
  ]),{capture:3,unattributed:3,journal:1,'journal+snapshot':1,snapshot:1});
});
test('exclusive owners cannot overlap other holders',()=>{
  assert.throws(()=>attribute({Asked:1,Acquired:10},[h('exclusive',0,4),h('reader',2,5,true)]));
});
test('the audit acquisition itself is not prior ownership',()=>{
  const self={...h('audit',5,9),Asked:1};
  assert.deepEqual(attribute(self,[self]),{unattributed:4});
});
