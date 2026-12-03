import assert from 'node:assert/strict';
import {test} from 'node:test';
import {acquire,offers} from './acquire.mjs';

test('skipped and repeated offers cannot create uncharged independent evidence',()=>{
 const schedule=Array.from({length:40},(_,issue)=>({issue,manifest:issue<32?0:issue===32?null:issue}));
 const buys=[];
 const stream={schedule,read:issue=>{buys.push(issue);return {id:issue<32?0:issue,a:1,b:0};}};
 const r=acquire(stream,'lookup1');
 assert.deepEqual(buys,[0,33,34,35,36,37,38,39]);
 assert.equal(r.spend,72);assert.equal(r.roots,8);
 assert.equal(r.lookups,40);
 assert.equal(r.crossing.release,42);
 buys.length=0;
 const f=acquire(stream,'fifo');
 assert.equal(f.spend,96);
 assert.equal(buys.length,24);
 assert.equal(f.roots,1);
 assert.equal(f.crossing,null);
});

test('perfect fresh free manifests match the post-purchase control',()=>{
 const s=offers(55121,1,1,.25);
 const [a,b]=['fifo','manifest'].map(p=>acquire(s,p));
 assert.equal(a.spend,b.spend);
 assert.equal(a.roots,b.roots);
 assert.deepEqual(a.crossing,b.crossing);
 const dishonest={...s,read:t=>({...s.read(t),id:999})};
 assert.throws(()=>acquire(dishonest,'manifest'),/unverified lineage/);
});
