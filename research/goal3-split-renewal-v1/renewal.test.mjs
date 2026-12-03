import assert from 'node:assert/strict';
import {test} from 'node:test';
import {firstCrossing,fixedSign,schedule} from './renewal.mjs';

test('fixed sign rule needs seven unanimous signs at size .01',()=>{
 const r=Array.from({length:7},(_,i)=>({issue:i,release:i+2,a:1,b:0}));
 assert.equal(fixedSign(r.slice(0,6),1),null);
 assert.deepEqual(fixedSign(r,1),{origin:6,release:8});
 assert.equal(fixedSign(r,-1),null);
});

test('crossing is monotone in time, causal, and respects direction',()=>{
 const r=Array.from({length:12},(_,i)=>({issue:i*3,release:i*3+2,a:1,b:0}));
 const full=firstCrossing(r,1);
 assert(full);
 assert.equal(firstCrossing(r,1,full.release-1),null);
 assert.deepEqual(firstCrossing(r,1,full.release),full);
 assert.equal(firstCrossing(r,-1),null);
 assert.equal(firstCrossing(r.map(r=>({...r,b:1})),1),null);
});
test('renewal is booked only after authorization, and larger budgets preserve pair prefix',()=>{
 const scored=Array.from({length:512},()=>({p:[.65,.35]}));
 assert.deepEqual(schedule(533,scored,{split:-1,direction:1},24),[]);
 const fresh=schedule(533,scored,{split:400,direction:1},24);
 const short=schedule(533,scored,{split:400,direction:1},12);
 assert.equal(fresh.length,1);
 assert.equal(fresh[0].receipts[0].issue,416);
 assert.deepEqual(short[0].receipts,fresh[0].receipts.slice(0,12));
});
