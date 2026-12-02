import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const sum=xs=>xs.reduce((a,b)=>a+b,0);
const median=xs=>{
  if(!xs.length)return null;
  const a=xs.toSorted((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2e6;
};
const intersect=(s,a,b)=>Math.max(0,Math.min(s.end,b)-Math.max(s.start,a));
const order=(a,b)=>a.start-b.start||a.end-b.end;
const families={
  'entry':'other','install':'other','owner-queue':'lock-queue','fence-queue':'lock-queue',
  'source':'source','adopt':'adopt','image-open':'build','image-write':'build','image-close':'build',
  'reopen':'verify-image','verify':'verify-image','fence-digest':'revalidate-source',
  'manifest-rows':'manifest','manifest-commit':'manifest',
};
function summarize(rows){
  if(!rows.length)return {n:0};
  const dominant={},sealWidths={};
  for(const r of rows){
    const k=Object.entries(r.families).sort((a,b)=>b[1]-a[1])[0]?.[0]??'no-seal';
    dominant[k]=(dominant[k]??0)+1;
    for(const width of r.widths)sealWidths[width]=(sealWidths[width]??0)+1;
  }
  const medianBy=key=>Object.fromEntries([...new Set(rows.flatMap(r=>Object.keys(r[key])))].sort()
    .map(k=>[k,median(rows.map(r=>r[key][k]??0))]));
  return {n:rows.length,uniqueMarkers:new Set(rows.map(r=>r.marker).filter(Boolean)).size,
    dominant,sealWidths,windowMedianMs:median(rows.map(r=>r.window)),
    sealMedianMs:median(rows.map(r=>r.seal)),
    unmatchedMaxNs:Math.max(...rows.map(r=>r.unmatched)),
    familyMedianMs:medianBy('families'),detailMedianMs:medianBy('details')};
}
function wave(w,prefix,offers,markers,seals,details){
  const rows=[];
  for(const c of w.Capture){
    const id=prefix+String(c.Index).padStart(2,'0'), t=offers.get(id);
    assert(offers.delete(id),'missing offer '+id);
    assert.equal(c.Ack,t.Committed,id);
    const first=t.SlotChecks[0];
    if(first.Physical<first.PhysicalCap&&first.Logical<first.LogicalCap)continue;
    const a=first.AtNS;
    const marker=markers.find(m=>m.AtNS>=a&&m.AtNS<=t.AdmissionEndNS);
    const b=marker?.AtNS??t.AdmissionEndNS;
    const seal=sum(seals.map(s=>intersect(s,a,b)));
    const phases={},groups={},widths=new Set();
    for(const s of details){
      const d=intersect(s,a,b);
      if(!d)continue;
      const g=families[s.label];
      phases[s.label]=(phases[s.label]??0)+d;
      groups[g]=(groups[g]??0)+d;
      widths.add(s.width);
    }
    const unmatched=seal-sum(Object.values(phases));
    assert(unmatched>=0&&seal<=b-a,id);
    if(unmatched)groups.unmatched=unmatched;
    rows.push({group:!c.Ack?'busy':c.ElapsedUS<100000?'timely':'late',
      marker:marker?.AtNS,seal,window:b-a,details:phases,families:groups,widths,unmatched});
  }
  return Object.fromEntries(['timely','late','busy'].map(g=>{
    const group=rows.filter(r=>r.group===g);
    return [g,{released:summarize(group.filter(r=>r.marker)),censored:summarize(group.filter(r=>!r.marker))}];
  }));
}

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const arms=[];
  let offers=new Map(),markers=[],seals=[],detail=[];
  for(const l of log.split('\n')){
    let m=l.match(/LAB_CAPTURE_OFFER_PHASE (.+)$/);
    if(m){
      const t=JSON.parse(m[1]);
      assert(!offers.has(t.ID));
      offers.set(t.ID,t);
    }
    m=l.match(/LAB_CAPACITY_RELEASE (.+)$/);
    if(m){
      const t=JSON.parse(m[1]);
      if(t.Kind==='marker')markers.push(t);
    }
    m=l.match(/LAB_WORKER_SPAN (phase seal|seal-detail [\w-]+) (\d+) (\d+) (\d+)$/);
    if(m){
      const [,kind,n,start,end]=m;
      assert(+start>0&&+end>=+start);
      if(kind==='phase seal')seals.push({start:+start,end:+end});
      else{
        const label=kind.slice('seal-detail '.length);
        assert(Object.hasOwn(families,label),label);
        detail.push({label,width:+n,start:+start,end:+end});
      }
    }
    m=l.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]);
    arms.push(First.Arm);
    if(First.Arm==='trace'){
      assert.equal(offers.size,First.Capture.length+Resumed.Capture.length);
      assert.equal(sum(markers.map(m=>m.Count)),8+First.Retired+Resumed.Retired);
      markers.sort((a,b)=>a.AtNS-b.AtNS);
      seals.sort(order);detail.sort(order);
      for(const spans of [seals,detail])assert(spans.every((s,i)=>i===0||spans[i-1].end<=s.start));
      assert(seals.length&&detail.length);
      const widths={},built={},adopted={},sealRuns={};
      let i=0;
      for(const s of seals){
        const batch=[];
        for(;i<detail.length&&detail[i].start<s.end;i++){
          const d=detail[i];
          assert(d.start>=s.start&&d.end<=s.end);
          if(batch.length)assert.equal(batch.at(-1).end,d.start);
          batch.push(d);
        }
        assert.equal(batch[0]?.label,'entry');
        assert.equal(batch.at(-1).label,'install');
        const width=batch[0].width;
        assert(width>0&&batch.every(d=>d.width===width));
        widths[width]=(widths[width]??0)+1;
        const route=batch.some(d=>d.label==='image-write')?built:adopted;
        route[width]=(route[width]??0)+1;
        const key=(route===built?'built-':'adopted-')+width;
        (sealRuns[key]??=[]).push(batch);
      }
      assert.equal(i,detail.length);
      const first=wave(First,'mixed-reopen-',offers,markers,seals,detail);
      const resumed=wave(Resumed,'resumed-reopen-',offers,markers,seals,detail);
      assert(!offers.size);
      const fullSeal=Object.fromEntries(Object.entries(sealRuns).map(([k,batches])=>{
        const labels=[...new Set(batches.flatMap(batch=>batch.map(d=>d.label)))].sort();
        const detailMedianMs=Object.fromEntries(labels.map(label=>[label,median(
          batches.map(batch=>sum(batch.filter(d=>d.label===label).map(d=>d.end-d.start))))]));
        return [k,{n:batches.length,medianMs:median(batches.map(b=>b.at(-1).end-b[0].start)),detailMedianMs}];
      }));
      console.log(JSON.stringify({build,first,resumed,widths,built,adopted,fullSeal}));
    }else assert(!offers.size&&!markers.length&&!seals.length&&!detail.length);
    offers=new Map();markers=[];seals=[];detail=[];
  }
  assert.deepEqual(arms,['control','trace','trace','control']);
  assert(!offers.size&&!markers.length&&!seals.length&&!detail.length);
}
