import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const sum=xs=>xs.reduce((a,b)=>a+b,0);
const overlap=(s,a,b)=>Math.max(0,Math.min(s.end,b)-Math.max(s.start,a));
const median=xs=>{
  if(!xs.length)return null;
  const sorted=xs.toSorted((a,b)=>a-b);
  return (sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2e6;
};
const order=(a,b)=>a.start-b.start||a.end-b.end;
const engineLabels=['engine-flush','engine-lock','engine-checkpoint','engine-cleanup','engine-fallback-sync','engine-file-close'];
const checkpointLabels=['checkpoint-setup','checkpoint-snapshot','checkpoint-index','checkpoint-metapage','checkpoint-header','checkpoint-finish'];
const describe=(batches,windows)=>{
  const rows=[];
  for(const {a,b} of windows){
    const r={outer:0,engine:{},checkpoint:{}};
    for(const batch of batches){
      const duration=overlap(batch.outer,a,b);
      if(!duration)continue;
      r.outer+=duration;
      for(const [key,spans] of [['engine',batch.engine],['checkpoint',batch.checkpoint]]){
        for(const s of spans){
          const d=overlap(s,a,b);
          if(d)r[key][s.label]=(r[key][s.label]??0)+d;
        }
      }
    }
    const engineRemainder=r.outer-sum(Object.values(r.engine));
    const checkpointRemainder=(r.engine['engine-checkpoint']??0)-sum(Object.values(r.checkpoint));
    assert(engineRemainder>=0&&checkpointRemainder>=0);
    r.engine['outside-engine']=engineRemainder;
    r.checkpoint['outside-checkpoint-detail']=checkpointRemainder;
    rows.push(r);
  }
  const parts=key=>Object.fromEntries([...new Set(rows.flatMap(r=>Object.keys(r[key])))].sort()
    .map(k=>[k,median(rows.map(r=>r[key][k]??0))]));
  const dominant=key=>rows.reduce((out,r)=>{
    const k=Object.entries(r[key]).filter(([,ms])=>ms>0).sort((a,b)=>b[1]-a[1])[0]?.[0]??'none';
    return {...out,[k]:(out[k]??0)+1};
  },{});
  return {n:rows.length,closeOverlap:rows.filter(r=>r.outer>0).length,closeMedianMs:median(rows.map(r=>r.outer)),
    engineMedianMs:parts('engine'),checkpointMedianMs:parts('checkpoint'),
    engineDominant:dominant('engine'),checkpointDominant:dominant('checkpoint')};
};
function resumed(w,offers,markers,batches){
  const windows={late:[],timely:[],busy:[],busyCensored:[]};
  for(const c of w.Capture){
    const id='resumed-reopen-'+String(c.Index).padStart(2,'0'), t=offers.get(id);
    assert(t&&c.Ack===t.Committed,id);
    const f=t.SlotChecks[0];
    if(f.Logical<f.LogicalCap&&f.Physical<f.PhysicalCap)continue;
    const a=f.AtNS,m=markers.find(x=>x.AtNS>=a&&x.AtNS<=t.AdmissionEndNS);
    const k=!c.Ack?(m?'busy':'busyCensored'):c.ElapsedUS<100000?'timely':'late';
    assert(m||!c.Ack,id);
    windows[k].push({a,b:m?.AtNS??t.AdmissionEndNS,marker:m?.AtNS});
  }
  return Object.fromEntries(Object.entries(windows).map(([k,ws])=>[k,{
    ...describe(batches,ws),uniqueMarkers:new Set(ws.map(w=>w.marker).filter(Boolean)).size,
  }]));
}
function verifySequence(spans,labels){
  assert(spans.every((s,i)=>i===0||spans[i-1].end===s.start));
  assert.deepEqual(spans.map(s=>s.label),labels);
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const arms=[];
  let outer=[],inner=[],markers=[],offers=new Map();
  for(const l of log.split('\n')){
    let m=l.match(/LAB_WORKER_SPAN (seal-detail image-close|close-detail [\w-]+) (\d+) (\d+) (\d+)$/);
    if(m){
      const [,kind,w,a,b]=m;
      assert(+a>0&&+b>=+a);
      const dst=kind.startsWith('seal-')?outer:inner;
      dst.push({label:kind.split(' ')[1],width:+w,start:+a,end:+b});
    }
    m=l.match(/LAB_CAPTURE_OFFER_PHASE (.+)$/);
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
    m=l.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]);
    arms.push(First.Arm);
    if(First.Arm==='trace'){
      outer.sort(order);inner.sort(order);markers.sort((a,b)=>a.AtNS-b.AtNS);
      assert(outer.length>0&&outer.every((o,i)=>i===0||outer[i-1].end<=o.start));
      assert.equal(sum(markers.map(m=>m.Count)),8+First.Retired+Resumed.Retired);
      assert.equal(offers.size,First.Capture.length+Resumed.Capture.length);
      let i=0;
      const batches=outer.map(outer=>{
        const engine=[],checkpoint=[];
        for(;i<inner.length&&inner[i].start<outer.end;i++){
          const s=inner[i];
          assert(s.start>=outer.start&&s.end<=outer.end&&s.width===outer.width);
          (s.label.startsWith('engine-')?engine:checkpoint).push(s);
        }
        verifySequence(engine,engineLabels);
        if(checkpoint.length){
          const parent=engine[2];
          assert(checkpoint.every(s=>s.start>=parent.start&&s.end<=parent.end));
          const compact=checkpoint.some(s=>s.label==='checkpoint-compact');
          verifySequence(checkpoint,compact?[...checkpointLabels,'checkpoint-compact']:checkpointLabels);
        }
        return {outer,engine,checkpoint};
      });
      assert.equal(i,inner.length);
      const byWidth=Object.fromEntries([...new Set(outer.map(s=>s.width))].sort((a,b)=>a-b).map(w=>{
        const selected=batches.filter(r=>r.outer.width===w);
        return [w,{...describe(selected,selected.map(x=>({a:x.outer.start,b:x.outer.end}))),
          checkpoints:selected.filter(r=>r.checkpoint.length).length,
          compacted:selected.filter(r=>r.checkpoint.some(s=>s.label==='checkpoint-compact')).length}];
      }));
      console.log(JSON.stringify({build,byWidth,resumed:resumed(Resumed,offers,markers,batches)}));
    }else assert(!outer.length&&!inner.length&&!markers.length&&!offers.size);
    outer=[];inner=[];markers=[];offers=new Map();
  }
  assert.deepEqual(arms,['control','trace','trace','control']);
  assert(!outer.length&&!inner.length&&!markers.length&&!offers.size);
}
