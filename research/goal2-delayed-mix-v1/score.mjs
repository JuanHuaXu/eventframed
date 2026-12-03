import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
function read(name){
  try{return readFileSync(join(dir,name),'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(join(dir,name+'.gz'))).toString();}
}
const checks=read('checks.txt');
for(const n of ['PacedLabels','ReleasedLabelControls','DelayedMixControls'])assert.ok(checks.includes('--- PASS: Test'+n+' ('));
const raw=read('ordinary.txt');
assert.match(raw,/--- PASS: TestDelayedMixStudy /);
const arms=['blockStart','jitterLatest','carry','static','adaptive'];
const worlds=['prior_forward','prior_reverse','prior_adverse','prior_favorable','up','down','prior_boundary','selected_negative'];
const channels=['independent','mixed','shared','swap'];
const scenarios=['clean2','clean8','noise2','selected8'];
const groups=new Map();
for(const m of raw.matchAll(/^DELAYED_MIX ({.*})$/gm)){
  const r=JSON.parse(m[1]);
  assert.equal(r.Reads,32);
  assert.ok(worlds.includes(r.World)&&channels.includes(r.Channel)&&scenarios[r.Scenario]);
  assert.ok(r.Seed>=481000&&r.Seed<481256);
  assert.ok([r.Fixed,r.Mature,...r.Loss].every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert.equal(r.Loss.length,5);
  assert.equal(r.NS.length,5);
  assert.equal(r.Votes.length,5);
  assert.ok(r.NS.every(x=>Number.isFinite(x)&&x>0));
  assert.ok(r.Votes.every(x=>Number.isInteger(x)&&x>=0&&x<=512));
  const key=[r.Scenario,r.Channel,r.World].join('/');
  if(!groups.has(key))groups.set(key,new Map());
  assert.ok(!groups.get(key).has(r.Seed));
  groups.get(key).set(r.Seed,r);
}
assert.equal(groups.size,4*4*8);
for(const g of groups.values())assert.equal(g.size,256);
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const ci=xs=>{
  const m=mean(xs),half=1.96*Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length*(xs.length-1)));
  return {mean:m,ci95:[m-half,m+half]};
};
const cells=scenarios.flatMap((scenario,s)=>channels.map(channel=>{
  const byWorld=Object.fromEntries(worlds.map(w=>[w,[...groups.get([s,channel,w].join('/')).values()]]));
  const metrics=Object.fromEntries(arms.map((arm,a)=>[arm,Object.fromEntries(worlds.map(w=>{
    const rows=byWorld[w],delta=ci(rows.map(r=>r.Loss[a]-r.Fixed));
    const reference=mean(rows.map(r=>r.Fixed-r.Mature));
    if(w==='prior_forward'||w==='up')assert.ok(reference>0);
    return [w,{delta,recovery:w==='prior_forward'||w==='up'?-delta.mean/reference:null,
      versusJitter:ci(rows.map(r=>r.Loss[a]-r.Loss[1])),localNS:mean(rows.map(r=>r.NS[a])),
      active:mean(rows.map(r=>r.Votes[a]))}];
  }))]));
  const gates=Object.fromEntries(arms.map(a=>{
    const m=metrics[a];
    return [a,{forward:m.prior_forward.recovery>=.75,up:m.up.recovery>=.75,
      reverse:m.down.delta.ci95[1]<=.0001,stationary:m.prior_adverse.delta.ci95[1]<=.0001}];
  }));
  return {scenario,channel,metrics,gates};
}));
console.log(JSON.stringify({rows:groups.size*256,cells,promote:cells.every(c=>Object.values(c.gates.adaptive).every(Boolean))},null,2));
