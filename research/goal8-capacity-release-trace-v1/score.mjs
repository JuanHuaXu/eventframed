import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2];
const median=xs=>{
  if(!xs.length)return null;
  const a=xs.toSorted((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2e6;
};
const p95=xs=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*.95)-1]/1e6:null;
const full=c=>c.Physical>=c.PhysicalCap||c.Logical>=c.LogicalCap;
const next=(xs,at,end)=>xs.find(t=>t>=at&&t<=end);
function wave(result,prefix,rows,markers,signals,capReasons){
  const checks={physicalOnly:0,logicalOnly:0,both:0,open:0};
  const request=[];
  for(const c of result.Capture){
    const id=prefix+String(c.Index).padStart(2,'0'), t=rows.get(id);
    assert(rows.delete(id),'missing trace '+id);
    const ck=t.SlotChecks??[], wakes=t.SlotWakes??[];
    assert(ck.length>0&&ck.length===t.Attempts,id);
    assert(t.StartedNS>0&&t.AdmissionEndNS>=t.StartedNS,id);
    let prev=t.StartedNS;
    for(const v of ck){
      assert(v.AtNS>=prev&&v.AtNS<=t.AdmissionEndNS,id);
      const ph=v.Physical>=v.PhysicalCap, lg=v.Logical>=v.LogicalCap;
      assert(v.Physical<=v.PhysicalCap&&v.Logical<=v.LogicalCap,id);
      checks[ph?(lg?'both':'physicalOnly'):(lg?'logicalOnly':'open')]++;
      prev=v.AtNS;
    }
    assert.equal(!full(ck.at(-1)),c.Ack,id);
    assert(ck.slice(0,-1).every(full),id);
    for(const at of wakes)assert(at>=ck[0].AtNS&&at<=t.AdmissionEndNS,id);
    if(!full(ck[0]))continue;
    const end=t.AdmissionEndNS, start=ck[0].AtNS;
    const marker=next(markers,start,end), signal=next(signals,start,end);
    const afterWake=wakes.map(at=>[at,ck.find(v=>v.AtNS>=at)]).filter(([,v])=>v);
    request.push({
      group:c.Ack?(c.ElapsedUS<1e5?'timely':'late'):capReasons.get(id),
      noMarker:marker===undefined,
      markerLowerBoundLate:marker!==undefined&&c.SendUS*1000+marker-t.StartedNS>=1e8+30000,
      firstMarker:marker===undefined?null:marker-start,
      firstSignal:signal===undefined?null:signal-start,
      wakeRetry:afterWake.map(([at,v])=>v.AtNS-at),
      wakeRetryFull:afterWake.filter(([,v])=>full(v)).length,
      wakes:wakes.length,
    });
  }
  const cohorts={};
  for(const k of ['timely','late','budget','queue_full']){
    const a=request.filter(r=>r.group===k);
    if(!a.length){cohorts[k]={n:0};continue;}
    const wr=a.flatMap(r=>r.wakeRetry);
    cohorts[k]={
      n:a.length,noMarkerBeforeAdmissionEnd:a.filter(r=>r.noMarker).length,
      markerLowerBoundLate:a.filter(r=>r.markerLowerBoundLate).length,
      firstFullToMarkerMedianMs:median(a.map(r=>r.firstMarker).filter(n=>n!==null)),
      firstFullToSignalMedianMs:median(a.map(r=>r.firstSignal).filter(n=>n!==null)),
      wakeToCheckMedianMs:median(wr),wakeToCheckP95Ms:p95(wr),
      wakes:a.reduce((n,r)=>n+r.wakes,0),wakeChecks:wr.length,
      wakeChecksStillFull:a.reduce((n,r)=>n+r.wakeRetryFull,0),
    };
  }
  assert.equal(Object.values(cohorts).reduce((n,r)=>n+r.n,0),request.length);
  return {checks,cohorts};
}
for(const build of ['ordinary','race']){
  let events=[], trace=new Map(), reasons=new Map(), arms=[];
  for(const line of readFileSync(join(dir,build+'.txt'),'utf8').split('\n')){
    const event=line.match(/LAB_CAPACITY_RELEASE (.+)$/);
    if(event)events.push(JSON.parse(event[1]));
    if(line.trim().startsWith('{')&&line.includes('"msg":"capture capacity wait"')){
      const row=JSON.parse(line.trim());
      if(/^(mixed|resumed)-reopen-\d+$/.test(row.id))reasons.set(row.id,row.result);
    }
    const offer=line.match(/LAB_CAPTURE_OFFER_PHASE (.+)$/);
    if(offer){
      const row=JSON.parse(offer[1]);
      assert(!trace.has(row.ID));
      trace.set(row.ID,row);
    }
    const report=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!report)continue;
    const {First,Resumed}=JSON.parse(report[1]);
    arms.push(First.Arm);
    if(First.Arm==='trace'){
      assert.equal(trace.size,192);
      assert(events.every(e=>e.AtNS>0&&['marker','wake'].includes(e.Kind)));
      events.sort((a,b)=>a.AtNS-b.AtNS);
      const markers=events.filter(e=>e.Kind==='marker').map(e=>e.AtNS);
      const signals=events.filter(e=>e.Kind==='wake').map(e=>e.AtNS);
      assert(markers.length>0&&signals.length>0);
      const markerToSignal=markers.map(at=>next(signals,at,Infinity)-at);
      assert(markerToSignal.every(Number.isFinite));
      const released=events.filter(e=>e.Kind==='marker').reduce((n,e)=>n+e.Count,0);
      assert.equal(released,8+First.Retired+Resumed.Retired);
      const first=wave(First,'mixed-reopen-',trace,markers,signals,reasons);
      const resumed=wave(Resumed,'resumed-reopen-',trace,markers,signals,reasons);
      console.log(JSON.stringify({build,first,resumed,
        markerBatches:markers.length,signals:signals.length,
        offeredSlotReleases:released,
        markerToSignalMedianMs:median(markerToSignal),markerToSignalP95Ms:p95(markerToSignal)}));
    }else assert.equal(events.length,0);
    assert.equal(trace.size,0);
    events=[];reasons=new Map();
  }
  assert.deepEqual(arms,['control','trace','trace','control']);
  assert.equal(events.length,0);
  assert.equal(trace.size,0);
}
