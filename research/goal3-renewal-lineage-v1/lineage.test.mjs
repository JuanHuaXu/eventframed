import assert from 'node:assert/strict';
import {test} from 'node:test';
import {drawLineages,qualify,rootReceipts} from './lineage.mjs';

test('one underlying favorable pair never earns eight units of evidence',()=>{
 const r=Array.from({length:8},(_,slot)=>({root:0,slot,issue:slot*3,release:slot*3+2,a:1,b:0}));
 const s=qualify(r,8);
 assert(s.rawAny);assert(s.rawSign);
 assert.equal(s.firstAny,null);
 assert.equal(s.firstSign,null);
 assert.equal(s.rootMean,null);
});
test('root aggregation is causal and halts for missing declared slots',()=>{
 const rows=drawLineages(99,4,'fresh-flips',.25);
 assert.deepEqual(rootReceipts(rows,4,rows[3].release-1).means,[]);
 assert.equal(rootReceipts(rows,4,rows[3].release).means.length,1);
 const missing=rows.filter(x=>x.root!==0||x.slot!==2);
 assert.equal(rootReceipts(missing,4).means.length,0);
 assert.equal(rootReceipts(rows,4).means.length,6);
 assert.throws(()=>rootReceipts([...rows,rows[0]],4),/duplicate/);
});
test('independent single-slot specification reduces exactly to the old rules',()=>{
 for(let seed=100;seed<120;seed++){
  const r=drawLineages(seed,1,'exact-copy',.25),s=qualify(r,1);
  assert.deepEqual(s.rawAny,s.firstAny);
  assert.deepEqual(s.rawAny,s.rootMean);
  assert.deepEqual(s.rawSign,s.firstSign);
 }
});
