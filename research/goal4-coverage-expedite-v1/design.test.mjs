import assert from 'node:assert/strict';
import test from 'node:test';
import {designMask,auditMask} from './design.mjs';
import {accelerate} from '../goal4-expedited-receipts-v1/routes.mjs';
import {fixture,routes} from '../goal4-cap-transfer-v1/fixtures.mjs';

test('each completed offer block funds exactly one attempt without label access',()=>{
  const seen=[];
  const data=Array.from({length:512},(_,i)=>({features:(i*7)%64,get y(){throw Error('outcome not available');}}));
  for(const mode of ['coverage','stop-random']){
    seen.length=0;
    const got=designMask(data.length,i=>{seen.push(i);return data[i].features;},981,mode);
    assert(seen.every((t,i)=>!i||t>seen[i-1]));
    assert.deepEqual(auditMask(got.mask,i=>data[i].features),{
      attempts:got.attempts,chosenSlotTotal:got.chosenSlotTotal,occupied:got.occupied});
    assert.equal(got.attempts,15);
    for(let i=0;i+32<data.length;i+=32)assert.equal(got.mask.slice(i,i+32).reduce((x,y)=>x+y),1);
  }
});

test('changing future features cannot alter a previously issued attempt',()=>{
  const feat=i=>(i*i+13*i)%64,mid=220;
  const a=designMask(512,feat,791,'coverage');
  const b=designMask(512,i=>i>=mid?63^feat(i):feat(i),791,'coverage');
  assert.deepEqual(a.mask.slice(0,mid),b.mask.slice(0,mid));
});

test('an expedited route never purchases additional labels or releases the future',()=>{
  const {data}=fixture(81733,'persistent','main-triple','gated'),{late}=routes(data,81733);
  const {mask}=designMask(data.length,i=>data[i].features,81733,'coverage');
  const out=accelerate(late,mask);
  const times=s=>new Map(s.flatMap((xs,t)=>xs.map(i=>[i,t])));
  const src=times(late),dst=times(out.schedule);
  assert.equal(out.attempts,15);
  assert.equal(src.size,dst.size);
  for(const [issue,due] of src)assert.equal(dst.get(issue),mask[issue]?issue+4:due);
});

test('pair balance cannot distinguish opposite three-bit parity support',()=>{
  const parity=x=>((x>>0)^(x>>1)^(x>>2))&1;
  const features=[0,1].map(y=>Array.from({length:64},(_,i)=>i).filter(x=>parity(x)===y));
  const mask=new Uint8Array(32).fill(1);
  assert.equal(auditMask(mask,i=>features[0][i]).occupied,60);
  assert.equal(auditMask(mask,i=>features[1][i]).occupied,60);
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
    const hist=xs=>xs.reduce((counts,x)=>{
      counts[((x>>i)&1)|(((x>>j)&1)<<1)]++;return counts;
    },[0,0,0,0]);
    assert.deepEqual(hist(features[0]),hist(features[1]));
  }
  assert(features[0].every(x=>parity(x)===0));
  assert(features[1].every(x=>parity(x)===1));
});
