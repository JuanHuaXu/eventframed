import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const overlap=(a,b)=>Math.max(0,Math.min(a.end,b.end)-Math.max(a.start,b.start));
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function median(xs){
  if(!xs.length)return null;
  const a=xs.toSorted((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2e6;
}
const compare=(a,b)=>a.start-b.start||a.end-b.end;
const collect=(spans,window)=>spans.reduce((out,s)=>{
  const duration=overlap(s,window);
  if(duration)out[s.label]=(out[s.label]??0)+duration;
  return out;
},{});

function score(w,prefix,offers,markers,phases,pairs){
  const observations=[];
  for(const c of w.Capture){
    const id=prefix+String(c.Index).padStart(2,'0'), t=offers.get(id);
    assert(offers.delete(id),'missing offer '+id);
    const check=t.SlotChecks[0];
    assert(check.AtNS>=t.StartedNS&&check.AtNS<=t.AdmissionEndNS,id);
    if(check.Physical<check.PhysicalCap&&check.Logical<check.LogicalCap)continue;
    const start=check.AtNS,limit=t.AdmissionEndNS;
    const marker=markers.find(m=>m.AtNS>=start&&m.AtNS<=limit);
    const end=marker?.AtNS??limit;
    const byPhase=collect(phases,{start,end});
    const byPair=collect(pairs,{start,end});
    const uncovered=end-start-sum(Object.values(byPhase));
    assert(uncovered>=0,id);
    const readyNext=(t.SlotWakes??[]).flatMap(at=>{
      const next=t.SlotChecks.find(x=>x.AtNS>=at);
      if(!next)return [];
      return [collect(pairs,{start:at,end:next.AtNS})['owner-held']??0];
    });
    observations.push({
      group:!c.Ack?'busy':c.ElapsedUS<100000?'timely':'late',
      marker:marker?.AtNS,width:marker?.Count,wait:end-start,
      byPhase:{...byPhase,'outside-placement-step':uncovered},byPair,readyNext,
    });
  }
  const summarize=(rows)=>{
    if(!rows.length)return {n:0};
    const dominant={},width={};
    for(const r of rows){
      const biggest=Object.entries(r.byPhase).sort((a,b)=>b[1]-a[1])[0][0];
      dominant[biggest]=(dominant[biggest]??0)+1;
      const k=r.width??'censored';
      width[k]=(width[k]??0)+1;
    }
    const parts=key=>Object.fromEntries([...new Set(rows.flatMap(r=>Object.keys(r[key])))].sort()
      .map(k=>[k,median(rows.map(r=>r[key][k]??0))]));
    return {n:rows.length,uniqueMarkers:new Set(rows.map(r=>r.marker).filter(Boolean)).size,
      width,dominant,waitMedianMs:median(rows.map(r=>r.wait)),
      phaseMedianMs:parts('byPhase'),pairMedianMs:parts('byPair'),
      wakeChecks:rows.reduce((n,r)=>n+r.readyNext.length,0),
      wakeChecksOverlappingPair:rows.flatMap(r=>r.readyNext).filter(x=>x>0).length,
      wakeOverlapPairMedianMs:median(rows.flatMap(r=>r.readyNext))};
  };
  return Object.fromEntries(['timely','late','busy'].map(g=>{
    const group=observations.filter(r=>r.group===g);
    return [g,{released:summarize(group.filter(r=>r.marker)),censored:summarize(group.filter(r=>!r.marker))}];
  }));
}

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const arms=[];
  let offers=new Map(),markers=[],spans=[];
  for(const line of log.split('\n')){
    const offer=line.match(/LAB_CAPTURE_OFFER_PHASE (.+)$/);
    if(offer){
      const row=JSON.parse(offer[1]);
      assert(!offers.has(row.ID),'duplicate offer '+row.ID);
      offers.set(row.ID,row);
    }
    const release=line.match(/LAB_CAPACITY_RELEASE (.+)$/);
    if(release){
      const m=JSON.parse(release[1]);
      if(m.Kind==='marker')markers.push(m);
    }
    const trace=line.match(/LAB_WORKER_SPAN (\w+) ([\w-]+) (-?\d+) (\d+) (\d+)$/);
    if(trace){
      const [,kind,label,rev,start,end]=trace;
      assert(+start>0&&+end>=+start);
      spans.push({kind,label,rev:+rev,start:+start,end:+end});
    }
    const report=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!report)continue;
    const {First,Resumed}=JSON.parse(report[1]);
    arms.push(First.Arm);
    if(First.Arm==='trace'){
      const phases=spans.filter(s=>s.kind==='phase').sort(compare);
      const steps=spans.filter(s=>s.kind==='step').sort(compare);
      const pairs=spans.filter(s=>s.kind==='pair').sort(compare);
      assert(spans.length===phases.length+steps.length+pairs.length);
      assert(phases.some(s=>s.label==='seal')&&phases.some(s=>s.label==='reclaim'));
      assert(pairs.some(s=>s.label==='owner-held'));
      assert(phases.every((s,i)=>i===0||phases[i-1].end<=s.start));
      assert(steps.every((s,i)=>i===0||steps[i-1].end<=s.start));
      assert(phases.every(s=>steps.some(w=>w.start<=s.start&&w.end>=s.end)));
      const holds=pairs.filter(s=>s.label==='owner-held');
      assert(pairs.filter(s=>['native-delete','marker-commit'].includes(s.label))
        .every(s=>holds.some(h=>h.rev===s.rev&&h.start<=s.start&&h.end>=s.end)));
      markers.sort((a,b)=>a.AtNS-b.AtNS);
      assert(markers.every(m=>Number.isSafeInteger(m.AtNS)&&m.AtNS>0&&m.Count>0));
      assert.equal(sum(markers.map(m=>m.Count)),8+First.Retired+Resumed.Retired);
      assert.equal(offers.size,First.Capture.length+Resumed.Capture.length);
      const first=score(First,'mixed-reopen-',offers,markers,phases,pairs);
      const resumed=score(Resumed,'resumed-reopen-',offers,markers,phases,pairs);
      assert.equal(offers.size,0);
      console.log(JSON.stringify({build,first,resumed,spans:spans.length,markers:markers.length}));
    }else assert(!offers.size&&!markers.length&&!spans.length);
    offers=new Map();markers=[];spans=[];
  }
  assert.deepEqual(arms,['control','trace','trace','control']);
  assert(!offers.size&&!markers.length&&!spans.length);
}
