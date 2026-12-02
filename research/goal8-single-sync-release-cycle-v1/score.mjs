import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const sum=xs=>xs.reduce((a,b)=>a+b,0);
function median(xs){
  if(!xs.length)return null;
  const a=xs.toSorted((a,b)=>a-b);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2e6;
}
const p95=xs=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*.95)-1]/1e6:null;
const full=v=>v.Physical>=v.PhysicalCap||v.Logical>=v.LogicalCap;
const overlap=(s,a,b)=>Math.max(0,Math.min(s.end,b)-Math.max(s.start,a));
const order=(a,b)=>a.start-b.start||a.end-b.end;
function phasesIn(phases,a,b){
  const result={};
  for(const s of phases){
    const ns=overlap(s,a,b);
    if(ns)result[s.label]=(result[s.label]??0)+ns;
  }
  const gap=b-a-sum(Object.values(result));
  assert(gap>=0);
  if(gap)result.outside=gap;
  return result;
}
const parts=xs=>Object.fromEntries([...new Set(xs.flatMap(Object.keys))].sort()
  .map(k=>[k,median(xs.map(x=>x[k]??0))]));

function releaseCycles(markers,phases,steps,resumedStart){
  const cycles=markers.filter(m=>m.Count===8&&m.AtNS>=resumedStart).map(m=>{
    const at=m.AtNS, step=steps.find(s=>s.start<=at&&at<=s.end);
    assert(step,'release outside placement step');
    const inside=phases.filter(s=>s.start>=step.start&&s.end<=step.end);
    const seals=inside.filter(s=>s.label==='seal'&&s.end<=at);
    assert.equal(seals.length,1,'expected a single preceding batch seal');
    assert(inside.some(s=>s.label==='reclaim'&&s.start<=at&&at<=s.end),'release outside reclaim');
    const a=seals[0].start;
    return {duration:at-a,phases:phasesIn(inside,a,at)};
  });
  return {n:cycles.length,medianMs:median(cycles.map(c=>c.duration)),
    p95Ms:p95(cycles.map(c=>c.duration)),phaseMedianMs:parts(cycles.map(c=>c.phases))};
}
function groups(w,prefix,offers,markers,phases){
  const rows=[];
  for(const c of w.Capture){
    const t=offers.get(prefix+String(c.Index).padStart(2,'0'));
    assert(t&&c.Ack===t.Committed);
    const checks=t.SlotChecks,wakes=t.SlotWakes??[];
    assert(checks.length>0&&checks.length===t.Attempts);
    const first=checks[0], end=t.AdmissionEndNS;
    assert(checks.every((v,i)=>v.AtNS>=(checks[i-1]?.AtNS??t.StartedNS)&&v.AtNS<=end));
    assert.equal(!full(checks.at(-1)),c.Ack);
    if(!full(first))continue;
    const a=first.AtNS, marker=markers.find(m=>m.AtNS>=a&&m.AtNS<=end), b=marker?.AtNS??end;
    let ready='none';
    if(c.Ack){
      const lo=c.SendUS+t.CommitAtUS,hi=c.ElapsedUS-(t.HandlerUS-t.CommitAtUS);
      assert(hi>=lo-30);
      ready=lo>=100030?'after':hi<99970?'before':'uncertain';
    }
    const wake=wakes.flatMap(at=>{
      assert(at>=a&&at<=end);
      const v=checks.find(x=>x.AtNS>=at);
      return v?[v.AtNS-at]:[];
    });
    rows.push({group:!c.Ack?'busy':c.ElapsedUS<100000?'timely':'late',
      marker:marker?.AtNS,width:marker?.Count,elapsed:b-a,phases:phasesIn(phases,a,b),wake,ready});
  }
  const summarize=xs=>{
    const markers=new Set(xs.map(x=>x.marker).filter(Boolean));
    const widths={};
    for(const x of xs)if(x.width)widths[x.width]=(widths[x.width]??0)+1;
    const wake=xs.flatMap(x=>x.wake);
    return {n:xs.length,uniqueMarkers:markers.size,widths,
      waitMedianMs:median(xs.map(x=>x.elapsed)),waitP95Ms:p95(xs.map(x=>x.elapsed)),
      phaseMedianMs:parts(xs.map(x=>x.phases)),wakeN:wake.length,wakeMedianMs:median(wake),
      receiptReady:Object.fromEntries(['before','after','uncertain','none'].map(k=>[k,xs.filter(x=>x.ready===k).length]))};
  };
  return Object.fromEntries(['timely','late','busy'].map(k=>{
    const cohort=rows.filter(r=>r.group===k);
    return [k,{released:summarize(cohort.filter(r=>r.marker)),censored:summarize(cohort.filter(r=>!r.marker))}];
  }));
}

const dir=process.argv[2];
const serving=readFileSync(join(dir,'score.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
let index=0;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(dir,build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const arms=[];
  let offers=new Map(),markers=[],phases=[],steps=[];
  for(const line of log.split('\n')){
    let m=line.match(/LAB_CAPTURE_OFFER_PHASE (.+)$/);
    if(m){
      const t=JSON.parse(m[1]);
      assert(!offers.has(t.ID));
      offers.set(t.ID,t);
    }
    m=line.match(/LAB_CAPACITY_RELEASE (.+)$/);
    if(m){
      const t=JSON.parse(m[1]);
      if(t.Kind==='marker')markers.push(t);
    }
    m=line.match(/LAB_WORKER_SPAN (phase|step) ([\w-]+) (-?\d+) (\d+) (\d+)$/);
    if(m){
      const [,kind,label,,a,b]=m;
      assert(+a>0&&+b>=+a);
      (kind==='step'?steps:phases).push({label,start:+a,end:+b});
    }
    m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]), benchmark=serving[index++];
    const arm=First.Arm==='trace'?'candidate':First.Arm;
    assert(benchmark?.build===build&&benchmark.arm===arm);
    arms.push(arm);
    assert.equal(offers.size,First.Capture.length+Resumed.Capture.length);
    assert.equal(sum(markers.map(m=>m.Count)),8+First.Retired+Resumed.Retired);
    assert(phases.length&&steps.length);
    for(const xs of [phases,steps]){
      xs.sort(order);
      assert(xs.every((s,i)=>i===0||xs[i-1].end<=s.start));
    }
    assert(phases.every(s=>steps.some(w=>w.start<=s.start&&w.end>=s.end)));
    markers.sort((a,b)=>a.AtNS-b.AtNS);
    const resumedStart=Math.min(...[...offers.values()]
      .filter(t=>t.ID.startsWith('resumed-reopen-')).map(t=>t.StartedNS));
    assert(Number.isFinite(resumedStart));
    const cycles=releaseCycles(markers,phases,steps,resumedStart);
    const first=groups(First,'mixed-reopen-',offers,markers,phases);
    const resumed=groups(Resumed,'resumed-reopen-',offers,markers,phases);
    console.log(JSON.stringify({build,arm,cycles,first,resumed}));
    offers=new Map();markers=[];phases=[];steps=[];
  }
  assert.deepEqual(arms,['control','candidate','candidate','control']);
  assert(!offers.size&&!markers.length&&!phases.length&&!steps.length);
}
assert.equal(index,serving.length);
