import assert from 'node:assert/strict';
import {makeTape} from '../goal3-delayed-brier-blend-v1/tape.mjs';

const margin=.03;
const stakes=[.2,.4,.6,.8];
export const policies=['naive','protected','additive','affine','clean','pooled'];
export const worlds=['stationary','common','up-early','up-late','down-early','down-late'];
export const channels=['clean','in-bound','cue-breach','protected-breach'];

export function increment(a,b,rho,sign,policy){
  if(sign<0)return b-a-margin;
  if(policy==='affine')return a-rho-(1-rho)*(b+margin);
  if(policy==='additive')return (a-b-rho-margin)/(1+rho);
  return a-b-margin;
}

export function scenario(seed,world,noise,kind,channel){
  const reverse=world.startsWith('down-');
  const alias=world.includes('-')?world.split('-')[1]:world;
  const tape=makeTape(seed,alias,noise,kind);
  const rate=channel==='clean'?0:channel==='cue-breach'?.50:.20;
  const protectedRate=channel==='protected-breach'?.50:0;
  let state=(seed ^ 0x1d87c413)||1;
  const u=()=>{
    state ^= state<<13;
    state ^= state>>>17;
    state ^= state<<5;
    return (state>>>0)/4294967296;
  };
  const ticks=tape.ticks.map(r=>{
    const score=reverse?[r.score[1],r.score[0]]:r.score;
    if(!r.options)return {score};
    const random=r.options[r.random],cue=r.options[r.cue];
    const pack=(receipt,rho,actual)=>{
      const [oracleA,b]=reverse?[receipt.b,receipt.a]:[receipt.a,receipt.b];
      const flip=u()<actual;
      return {a:oracleA || Number(flip),b,rho,arrives:receipt.arrives,oracleA};
    };
    return {score,random:pack(random,0,protectedRate),cue:pack(cue,.20,rate)};
  });
  return {change:tape.change,ticks};
}

export function replay(tape,policy,stop=tape.ticks.length,trace=true){
  assert.ok(policies.includes(policy));
  const pending=[],forecasts=[];
  const wealth=new Float64Array(8).fill(1);
  let head=0, issued=0, protectedCount=0, used=0, split=-1, direction=0;
  let aSum=1,bSum=1,n=2,post=0;
  for(let t=0;t<stop;t++){
    while(head<pending.length&&pending[head].arrives<=t){
      const r=pending[head++];
      aSum+=r.a;
      bSum+=r.b;
      n++;
      if(policy==='pooled'||policy==='protected'&&!r.protected)continue;
      used++;
      const a=policy==='clean'?r.oracleA:r.a;
      const up=increment(a,r.b,r.rho,1,policy),down=increment(a,r.b,r.rho,-1,policy);
      let plus=0,minus=0;
      for(let i=0;i<4;i++){
        wealth[i]*=1+stakes[i]*up;
        wealth[4+i]*=1+stakes[i]*down;
        plus+=wealth[i];
        minus+=wealth[4+i];
      }
      if(split<0&&plus+minus>=800){
        split=t;
        direction=plus>=minus?1:-1;
      }
    }
    const row=tape.ticks[t], base=(aSum+bSum)/(2*n);
    const p=split<0?[base,base]:[aSum/n,bSum/n];
    if(trace)forecasts.push(p);
    if(t>=tape.change)post+=((p[0]-row.score[0])**2+(p[1]-row.score[1])**2)/2;
    if(row.random){
      const protectedRoute=issued%4===0,r=protectedRoute?row.random:row.cue;
      assert.ok(r.arrives>t);
      const item={a:r.a,b:r.b,rho:r.rho,arrives:r.arrives,protected:protectedRoute};
      if(policy==='clean')item.oracleA=r.oracleA;
      pending.push(item);
      issued++;
      protectedCount+=Number(protectedRoute);
    }
  }
  return {issued,protectedCount,settled:head,used,split,direction,forecasts,post:post/Math.max(1,stop-tape.change)};
}
