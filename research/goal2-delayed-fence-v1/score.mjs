import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {fixedBlendRecoveryCeiling} from './bounds.mjs';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
function read(name){
  try{return readFileSync(join(dir,name),'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(join(dir,name+'.gz'))).toString();}
}
const checks=read('checks.txt');
for(const n of ['PacedLabels','ReleasedLabelControls','DelayedMixControls','CarryFence'])
 assert.ok(checks.includes('--- PASS: Test'+n+' ('));
const raw=read('ordinary.txt');
assert.match(raw,/--- PASS: TestDelayedFenceStudy /);
const arms=['blockStart','jitterLatest','carry','gap','reactivate','negative'];
const worlds=['prior_forward','prior_reverse','prior_adverse','prior_favorable','up','down','prior_boundary','selected_negative'];
const channels=['independent','mixed','shared','swap'];
const scenarios=['clean2','clean8','noise2','selected8'];
const groups=new Map();
for(const m of raw.matchAll(/^DELAYED_FENCE ({.*})$/gm)){
  const r=JSON.parse(m[1]);
  assert.equal(r.Reads,32);
  assert.ok(worlds.includes(r.World)&&channels.includes(r.Channel)&&scenarios[r.Scenario]);
  assert.ok(r.Seed>=482500&&r.Seed<482756);
  assert.ok([r.Fixed,r.Mature,...r.Loss].every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  for(const k of ['Loss','NS','Votes','Cuts'])assert.equal(r[k].length,arms.length);
  assert.ok(r.NS.every(x=>Number.isFinite(x)&&x>0));
  for(const k of ['Votes','Cuts'])assert.ok(r[k].every(x=>Number.isInteger(x)&&x>=0&&x<=512));
  assert.deepEqual(r.Cuts.slice(0,3),[0,0,0]);
  const key=[r.Scenario,r.Channel,r.World].join('/');
  if(!groups.has(key))groups.set(key,new Map());
  assert.ok(!groups.get(key).has(r.Seed));
  groups.get(key).set(r.Seed,r);
}
assert.equal(groups.size,4*4*8);
for(const g of groups.values())assert.equal(g.size,256);
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const ci=xs=>{
  const m=mean(xs),h=1.96*Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length*(xs.length-1)));
  return {mean:m,ci95:[m-h,m+h]};
};
const cells=scenarios.flatMap((scenario,s)=>channels.map(channel=>{
  const byWorld=Object.fromEntries(worlds.map(w=>[w,[...groups.get([s,channel,w].join('/')).values()]]));
  const metrics=Object.fromEntries(arms.map((arm,a)=>[arm,Object.fromEntries(worlds.map(w=>{
    const rows=byWorld[w],delta=ci(rows.map(r=>r.Loss[a]-r.Fixed));
    const reference=mean(rows.map(r=>r.Fixed-r.Mature));
    if(w==='prior_forward'||w==='up')assert.ok(reference>0);
    return [w,{delta,reference,recovery:w==='prior_forward'||w==='up'?-delta.mean/reference:null,
      versusCarry:ci(rows.map(r=>r.Loss[a]-r.Loss[2])),localNS:mean(rows.map(r=>r.NS[a])),
      active:mean(rows.map(r=>r.Votes[a])),cuts:mean(rows.map(r=>r.Cuts[a]))}];
  }))]));
  const gates=Object.fromEntries(arms.map(a=>{
    const m=metrics[a];
    return [a,{forward:m.prior_forward.recovery>=.75,up:m.up.recovery>=.75,
      reverse:m.down.delta.ci95[1]<=.0001,stationary:m.prior_adverse.delta.ci95[1]<=.0001}];
  }));
  const f=arms.map(a=>metrics[a].prior_forward);
  const ceiling=fixedBlendRecoveryCeiling(Math.max(...f.map(m=>m.recovery)),f[0].reference,.020);
  return {scenario,channel,metrics,gates,fixedBlendForwardCeiling:ceiling};
}));
const promotes=arms.filter(a=>cells.every(c=>Object.values(c.gates[a]).every(Boolean)));
console.log(JSON.stringify({rows:groups.size*256,cells,promotes},null,2));
