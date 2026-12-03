import assert from 'node:assert/strict';
import {test} from 'node:test';
import {auditBurst} from './score.mjs';

const ready = {Refused:0, Expired:0, Reconciled:0, Wakes:0, DelayMS:0,
  QueueNS:1, BookNS:1, ApplyNS:1, SealNS:1, AttachNS:1, NoteNS:0,
  DeferredNS:0, ReceiptNS:0, PrepareNS:0, WriterWaitNS:0, WriterHoldNS:1, AppliedNS:Array(8).fill(20000000)};

test('ready applications are counted at the deadline and refused jobs stay in denominator',()=>{
  assert.equal(auditBurst(ready,true).timely,8);
  assert.equal(auditBurst({...ready,Refused:8,AppliedNS:[]},true).timely,0);
});

test('availability and FIFO timing are hard checks, not descriptive fields',()=>{
  assert.throws(()=>auditBurst({...ready,DelayMS:21},false));
  assert.throws(()=>auditBurst({...ready,AppliedNS:[20000001,...ready.AppliedNS.slice(1)]},false));
  assert.throws(()=>auditBurst({...ready,DeferredNS:1},true));
  assert.throws(()=>auditBurst({...ready,WriterWaitNS:1},true));
});
