import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const old="['staged','ragged','ragged','staged']";
const arms="['control','trace','trace','control']";
let code=readFileSync(new URL('../goal8-resumed-load-v1/score.mjs',import.meta.url),'utf8');
assert.equal(code.split(old).length,2);
const serving=[],log=console.log;
try{
  console.log=x=>serving.push(JSON.parse(x));
  await import('data:text/javascript;base64,'+Buffer.from(code.replace(old,arms)).toString('base64'));
}finally{console.log=log;}

const sum=xs=>xs.reduce((a,b)=>a+b,0);
const median=xs=>{
  const a=xs.toSorted((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2;
};
function remainder(total,parts){
  const rest=total-sum(parts);
  assert(rest>=-30,'subspans exceed parent: '+JSON.stringify({total,parts}));
  return Math.max(0,rest);
}
function quantify(w,traces,capacity,prefix){
  const rows=w.Capture.map(c=>{
    const id=prefix+String(c.Index).padStart(2,'0'), t=traces.get(id);
    assert(traces.delete(id),'missing trace '+id);
    assert(c.SendUS>=0&&c.ElapsedUS>=c.SendUS,t.ID);
    assert(t.Attempts>0,t.ID);
    assert.equal(t.Committed,c.Ack,t.ID);
    const capOutcome=capacity.get(id)??'not_full';
    if(!c.Ack){
      assert.equal(c.Fault,'capture_busy',t.ID);
      assert(t.CapPublishUS===0&&t.CommitAtUS===0,t.ID);
      assert(['budget','queue_full'].includes(capOutcome),t.ID);
    }else{
      assert(t.CommitAtUS>=t.AdmissionUS&&t.HandlerUS>=t.CommitAtUS,t.ID);
      remainder(t.HandlerUS-t.CommitAtUS,[t.CapPublishUS]);
      assert(['admitted','not_full'].includes(capOutcome),t.ID);
    }
    const work=t.CapDigestUS+t.CapIntentUS+t.CapNativeUS+t.CapVerifyUS+t.CapCommitUS;
    const phase={
      offer:c.SendUS,
      socketAndResponse:remainder(c.ElapsedUS,[c.SendUS,t.HandlerUS]),
      handlerOther:remainder(t.HandlerUS,[t.GateUS,t.AdmissionUS,t.CapPublishUS]),
      learningGate:t.GateUS,
      capacityAndPolicy:remainder(t.AdmissionUS,[t.AttemptUS]),
      appendOwner:t.CapOwnerUS,
      appendWork:work,
      attemptOther:remainder(t.AttemptUS,[t.CapOwnerUS,work]),
      publishQueue:t.PublishQueueUS,
      publishOwner:t.PublishOwnerUS,
      publishOther:remainder(t.CapPublishUS,[t.PublishQueueUS,t.PublishOwnerUS]),
    };
    const group=c.Ack?(c.ElapsedUS<1e5?'timely':'late'):'busy';
    const readyLo=c.SendUS+t.CommitAtUS;
    const readyHi=c.ElapsedUS-(t.HandlerUS-t.CommitAtUS);
    return {group,elapsed:c.ElapsedUS,attempts:t.Attempts,phase,readyLo,readyHi,capOutcome,
      admission:t.AdmissionUS,publish:t.CapPublishUS,
      native:t.CapNativeUS,verify:t.CapVerifyUS,manifestCommit:t.CapCommitUS};
  });
  return Object.fromEntries(['timely','late','busy'].map(group=>{
    const a=rows.filter(x=>x.group===group);
    if(!a.length)return [group,{n:0}];
    const keys=Object.keys(a[0].phase);
    const med=k=>median(a.map(x=>x[k]))/1000;
    const capReasons=[...new Set(a.map(x=>x.capOutcome))].sort();
    const out={n:a.length,medianMs:med('elapsed'),admissionMs:med('admission'),publishMs:med('publish'),
      medianAttempts:median(a.map(x=>x.attempts)),
      capacityOutcomes:Object.fromEntries(capReasons.map(k=>[k,a.filter(x=>x.capOutcome===k).length])),
      appendWorkDetailMs:Object.fromEntries(['native','verify','manifestCommit'].map(k=>[k,med(k)])),
      phaseMedianMs:Object.fromEntries(keys.map(k=>[k,median(a.map(x=>x.phase[k]))/1000])),
      dominant:Object.fromEntries(keys.map(k=>[k,a.filter(x=>k===keys.reduce((u,v)=>x.phase[u]>=x.phase[v]?u:v)).length]))};
    if(group==='late'){
      out.readyByDeadline={alreadyLate:a.filter(x=>x.readyLo>=100030).length,
        definitelyEarly:a.filter(x=>x.readyHi<99970).length};
      out.removePublishUSFits=a.filter(x=>x.elapsed-x.publish<1e5).length;
    }
    return [group,out];
  }));
}
let i=0;
for(const build of ['ordinary','race']){
  const traces=new Map();
  const capacity=new Map();
  const input=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  for(const line of input.split('\n')){
    if(line.trim().startsWith('{')&&line.includes('"msg":"capture capacity wait"')){
      const r=JSON.parse(line.trim());
      if(/^(mixed|resumed)-reopen-\d+$/.test(r.id)){
        assert(!capacity.has(r.id),'duplicate capacity result '+r.id);
        capacity.set(r.id,r.result);
      }
    }
    const phase=line.match(/LAB_CAPTURE_OFFER_PHASE (.+)$/);
    if(phase){
      const t=JSON.parse(phase[1]);
      assert(!traces.has(t.ID),'duplicate trace '+t.ID);
      traces.set(t.ID,t);
    }
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]),s=serving[i++];
    assert(s.build===build&&s.arm===First.Arm);
    let phases;
    if(s.arm==='trace'){
      assert.equal(traces.size,First.Capture.length+Resumed.Capture.length);
      phases={first:quantify(First,traces,capacity,'mixed-reopen-'),resumed:quantify(Resumed,traces,capacity,'resumed-reopen-')};
    }
    assert.equal(traces.size,0);
    capacity.clear();
    console.log(JSON.stringify({...s,phases}));
  }
  assert.equal(traces.size,0);
}
assert.equal(i,8);
