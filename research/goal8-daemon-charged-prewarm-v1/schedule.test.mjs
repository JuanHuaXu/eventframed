import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyPlan,measure,tick,seeds} from './schedule.mjs';

test('keeps work charged to the original prewarm offer',()=>{
  const plan={Offer:-45e6,Expires:-5e6,Start:-44e6,Done:-4e6,Code:200,Error:'',Proof:{
    Accepted:true,Attempted:true,Ready:true,Reused:false,Failure:'',BuildNS:20e6,
    BuildElapsedNS:33e6,Rows:720,NativeBytes:310000,PayloadBytes:1200000,ProcessCPUNS:22e6}};
  const r={Plan:plan,NativeBefore:{FixedRead:{}},Offers:Array.from({length:288},(_,i)=>({
    ID:`audit-${String(i).padStart(3,'0')}`,Op:'audit',Offer:i*30e6,Done:i*30e6+22e6,Code:200}))};
  verifyPlan(plan,1);
  assert.deepEqual([measure(r).readiness,measure(r).chargedNS,measure(r).firstMisses],[false,41e6,3]);
  plan.Offer=-44e6;
  assert.throws(()=>verifyPlan(plan,1));
});

test('uses identical service clocks for the readiness comparison',()=>{
  for(const s of seeds)for(let b=0;b<4;b++)for(let j=0;j<8;j++)for(const op of ['capture','recall','audit','rotate']){
    assert.equal(tick(s,b,j,op,0),tick(s,b,j,op,1));
    assert.equal(tick(s,b,j,op,2),tick(s,b,j,op,3));
  }
});
