import test from 'node:test';
import assert from 'node:assert/strict';
import {tick,seeds,competingWork,compareWarm} from './schedule.mjs';
import {tick as baseTick} from '../goal8-daemon-charged-prewarm-v1/schedule.mjs';

test('shifts only Capture and live Recall without changing pair timing',()=>{
  for(const seed of seeds)for(let b=0;b<4;b++)for(let j=0;j<12;j++){
    for(const op of ['capture','recall','audit','rotate']){
      for(let k=0;k<4;k++)assert.equal(tick(seed,b,j,op,k),baseTick(seed,b,j,op,k)-(['capture','recall'].includes(op)?950:0));
      assert.equal(tick(seed,b,j,op,0),tick(seed,b,j,op,1));
      assert.equal(tick(seed,b,j,op,2),tick(seed,b,j,op,3));
    }
  }
});

test('counts actual elapsed overlap rather than using offered count',()=>{
  const ms=1e6;
  const r={Plan:{Offer:-45*ms,Start:-43*ms,Done:-8*ms},Offers:[]};
  for(const op of ['capture','recall']){
    for(let i=0;i<80;i++)r.Offers.push({Op:op,Offer:-400*ms,Start:-400*ms,Done:-399*ms,Code:200});
    r.Offers.push({Op:op,Offer:-50*ms,Start:-50*ms,Done:-33*ms,Code:200});
    r.Offers.push({Op:op,Offer:-20*ms,Start:-7*ms,Done:2*ms,Code:200});
  }
  const result=competingWork(r);
  assert.equal(result.capture.overlapping,1);
  assert.equal(result.recall.nearOffered,2);
});

test('does not qualify a readiness result obtained without contention',()=>{
  const service={capture:{late:0,p99NS:15e6},recall:{late:0,p99NS:35e6},audit:{late:0,p99NS:19e6}};
  const base={service,freshNS:70e6,worker:{timely:100,failed:0},charged:{
    readiness:false,competing:{capture:{nearMisses:0,overlapping:0},recall:{nearMisses:0,overlapping:0}}}};
  const warm=structuredClone(base);
  warm.service.audit.p99NS=16e6;
  warm.charged.readiness=true;
  assert.equal(compareWarm(base,warm).qualified,false);
  warm.charged.competing.capture.overlapping=1;
  assert.equal(compareWarm(base,warm).qualified,true);
});
