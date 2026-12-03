import assert from 'node:assert/strict';
import {existsSync,readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const ns=1e6,valid=Number.isSafeInteger;
const sum=a=>a.reduce((x,y)=>x+y,0);
const add=(out,x)=>{for(const [k,v] of Object.entries(x))out[k]=(out[k]??0)+v;};
const p95=x=>x.length?[...x].sort((a,b)=>a-b)[Math.ceil(x.length*.95)-1]:null;
const snapshotKeys=['runtime_version','policy_version','contract_version','graph_version','posterior_version',
  'residual_version','abstraction_version','agency_version','evidence_epoch'];
const hash=/^[a-f0-9]{64}$/;

const stages=['event-lock','lookup','encode','state','tx-entry','tx-stage','tx-tail','publish','unlock-tail'];
const native=['native-before','native-lock','native-build','native-append','native-sync',
  'native-apply','native-checkpoint','native-after'];
export function splitPut(h){
  if(h.Owner!=='Put')return [h];
  assert(!h.Read);
  assert.equal(h.Put.N,8);
  assert.equal(h.Put.At.length,8);
  const bound=[h.Acquired,...h.Put.At,h.Released];
  assert(bound.every((x,i)=>valid(x)&&(!i||x>=bound[i-1])));
  return stages.map((name,i)=>({...h,Owner:'Put:'+name,Acquired:bound[i],Released:bound[i+1]}));
}

export function splitNative(h){
  const groups=splitPut(h);
  if(h.Owner!=='Put')return groups;
  assert.equal(h.Put.Native.N,7);
  assert.equal(h.Put.Native.At.length,7);
  const tail=groups[6],bound=[tail.Acquired,...h.Put.Native.At,tail.Released];
  assert(bound.every((x,i)=>valid(x)&&(!i||x>=bound[i-1])));
  const detail=native.map((name,i)=>({...h,Owner:'Put:'+name,Acquired:bound[i],Released:bound[i+1]}));
  return [...groups.slice(0,6),...detail,...groups.slice(7)];
}

export function attribute(waiter,holders){
  const {Asked:a,Acquired:b}=waiter;
  assert(valid(a)&&valid(b)&&a<=b);
  const hits=holders.filter(h=>h.Acquired<b&&h.Released>a&&h.Acquired<h.Released);
  const bounds=[...new Set([a,b,...hits.flatMap(h=>[Math.max(a,h.Acquired),Math.min(b,h.Released)])])].sort((x,y)=>x-y);
  const out={};
  for(let i=1;i<bounds.length;i++){
    const start=bounds[i-1],end=bounds[i];
    const owners=hits.filter(h=>h.Acquired<=start&&h.Released>=end);
    assert(owners.length<=1||owners.every(h=>h.Read),'overlapping exclusive holds');
    const label=[...new Set(owners.map(h=>h.Owner))].sort().join('+')||'unattributed';
    out[label]=(out[label]??0)+end-start;
  }
  assert.equal(sum(Object.values(out)),b-a);
  return out;
}

function route(r,n){
  assert.equal(r.Rows.length,n);
  const times=[];
  for(const x of r.Rows){
    assert(valid(x.Wait)&&x.Wait>=0&&valid(x.Call)&&x.Call>=0);
    assert.equal(x.Refused,x.Call===0);
    if(x.Refused)assert(x.Wait===0&&!x.Stale);
    if(!x.Refused&&!x.Stale)times.push(x.Wait+x.Call);
  }
  return {timely:times.filter(t=>t<=100*ns).length,p95:p95(times),
    refused:r.Rows.filter(x=>x.Refused).length, stale:r.Rows.filter(x=>x.Stale).length};
}

export function read(log,build){
  const marker='LOADED_STABLE_WAVE ';
  assert.match(log,/\nPASS\n/);
  for(const t of ['SourceDelay','SourceWake','HandoffCuts','HandoffIntegrity','DispositionFIFO',
    'DispositionRevocation','DispositionReceiptFirst'])assert(log.includes('--- PASS: TestLabAudit'+t+' ('));
  const rows=log.split('\n').filter(l=>l.startsWith(marker)).map(l=>JSON.parse(l.slice(marker.length)));
  assert.equal(rows.length,8);
  return rows.map((r,i)=>{
    const round=Math.floor(i/2),offset=[4,-18,12,22][round]*ns;
    assert.equal(r.Round,round);
    assert.equal(r.OffsetNS,offset);
    assert.equal(r.Arm,['Native','SQLite','SQLite','Native','SQLite','Native','Native','SQLite'][i]);
    assert.equal(r.Seed,[640,640,960,960][round]);
    assert(valid(r.OpenNS)&&r.OpenNS>0);
    assert.equal(r.Audit.length,12);
    const capture=route(r.Capture,40),recall=route(r.Recall,100),audit={},misses={};
    const spans=r.Owners??[];
    assert(spans.length>0);
    for(const h of spans){
      assert(h.Owner&&typeof h.Read==='boolean'&&[h.Asked,h.Acquired,h.Released].every(valid));
      assert(h.Asked<=h.Acquired&&h.Acquired<=h.Released);
    }
    const split=spans.flatMap(splitNative);
    const coarse=spans.flatMap(splitPut);
    const putHolds={};
    for(const h of split)if(h.Owner.startsWith('Put:'))putHolds[h.Owner]=(putHolds[h.Owner]??0)+h.Released-h.Acquired;
    const asked=spans.filter(s=>s.Owner==='LabApplyReady').sort((a,b)=>a.Asked-b.Asked);
    let applied=0,timely=0,traceCount=0,returned=0,recovered=0,headTimely=0,ceiling=96,fifoCeiling=96;
    const begins=r.Audit.map((a,index)=>a.Refused?Infinity:offset+index*80*ns+a.QueueNS);
    for(const [b,a] of r.Audit.entries()){
      const times=a.AppliedNS??[];
      assert.equal(a.Refused+a.Expired+times.length,8);
      const schedule=[Array(12).fill(0),[4,13,18,22,28,33,-1,43,49,7,12,8],
        Array(12).fill(0),[8,17,23,27,36,-1,40,51,6,16,3,26]][round];
      assert.equal(a.DelayMS,schedule[b]);
      assert.equal(a.Reconciled,0);
      if(round%2===0)assert.equal(a.Wakes+a.DeferredNS,0);
      if(a.DelayMS>=0)returned++;
      if(a.DelayMS<0||a.DelayMS>20)ceiling--;
      if(a.DelayMS<0)fifoCeiling--;
      if(a.DelayMS>20)fifoCeiling-=8;
      if(!a.Refused&&!a.Expired){
        assert(a.DelayMS>=0&&times[0]>=a.DelayMS*ns);
        recovered++;
        headTimely+=Number(times[0]<=20*ns);
      }
      const fast=times.filter(t=>t<=20*ns).length;
      applied+=times.length;
      timely+=fast;
      if(a.Refused)continue;
      const end=begins.slice(b+1).find(Number.isFinite)??Infinity;
      const mine=asked.filter(w=>w.Asked>=begins[b]&&w.Asked<end);
      traceCount+=mine.length;
      {
        assert.equal(mine.length>0,times.length>0);
        const measured=sum(mine.map(w=>w.Acquired-w.Asked));
        assert(Math.abs(measured-a.WriterWaitNS)<=.5*ns*mine.length);
      }
      const group={};
      for(const w of mine){
        const details=attribute(w,split);
        const plain=attribute(w,spans);
        assert.equal(sum(Object.entries(details).filter(([k])=>k.startsWith('Put:')).map(([,v])=>v)),plain.Put??0);
        assert.equal(sum(native.map(k=>details['Put:'+k]??0)),attribute(w,coarse)['Put:tx-tail']??0);
        add(group,details);
      }
      add(audit,group);
      if(fast!==8)add(misses,group);
    }
    assert.equal(traceCount,asked.length);
    assert.equal(applied,r.Applied);
    assert.equal(applied,r.Replayed);
    assert(valid(r.UniqueJournals)&&r.UniqueJournals>=0&&r.UniqueJournals<=100-recall.refused-recall.stale);
    assert(timely<=ceiling);
    if(returned===recovered)assert(timely<=fifoCeiling);
    assert.equal(r.Packed.length,100);
    for(const [j,p] of r.Packed.entries()){
      assert.equal(typeof p.Target,'boolean');
      const ok=!r.Recall.Rows[j].Refused&&!r.Recall.Rows[j].Stale;
      if(ok){
        assert.match(p.Digest,hash);
        assert.match(p.Prefix,hash);
        for(const k of snapshotKeys)assert(valid(p.Snapshot[k])&&p.Snapshot[k]>=0);
      }else assert(p.Digest===''&&!p.Target&&p.Prefix==='');
    }
    assert.equal(r.Probes.length,24);
    for(const [j,p] of r.Probes.entries()){
      assert.equal(p.Live,j>=12);
      assert(valid(p.DurationNS)&&p.DurationNS>0);
      assert(Number.isFinite(p.ScoreDeficit)&&p.ScoreDeficit>=0);
      assert.equal(p.Exact,p.ScoreDeficit<=2e-6);
    }
    const probes={historical:p95(r.Probes.slice(0,12).map(p=>p.DurationNS)),
      live:p95(r.Probes.slice(12).map(p=>p.DurationNS)), exact:r.Probes.filter(p=>p.Exact).length};
    const captureCount=spans.filter(h=>h.Owner==='Put').length;
    assert(captureCount>=capture.timely&&captureCount<=40);
    const preEnginePerCapture=(putHolds['Put:native-before']??0)/captureCount;
    return {build,round,offset,seed:r.Seed,arm:r.Arm,capture,recall,applied,timely,traceCount,audit,misses,putHolds,
      captureCount,preEnginePerCapture,probes,open:r.OpenNS,uniqueJournals:r.UniqueJournals,
      ready:round%2===0,returned,recovered,headTimely,ceiling,fifoCeiling,
      packedTargets:r.Packed.filter(p=>p.Target).length,packets:r.Packed,
      targetsByQuery:Array.from({length:8},(_,query)=>{
        const offers=r.Packed.filter((_,i)=>i%8===query);
        return {offered:offers.length,packed:offers.filter(p=>p.Target).length};
      }),
      pass:capture.timely===40&&recall.timely>=99&&timely===96};
  });
}

export function comparePair(t,c){
  const diff=k=>t[k].p95===null||c[k].p95===null?null:t[k].p95-c[k].p95;
  const cDelta=diff('capture'),rDelta=diff('recall');
  const preEngineRatio=t.preEnginePerCapture/c.preEnginePerCapture;
  const pack=comparePacked(t.packets,c.packets);
  const bounded=cDelta!==null&&rDelta!==null&&cDelta<=3*ns&&rDelta<=3*ns&&t.probes.exact===24&&
    t.applied>=c.applied&&t.recovered>=c.recovered&&pack.targetDelta>=0&&pack.pairedTargetLoss===0;
  return {build:t.build,round:t.round,seed:t.seed,cDelta,rDelta,auditDelta:t.timely-c.timely,preEngineRatio,
    ...pack,
    component:bounded&&t.timely>=c.timely,
    combined:bounded&&t.pass&&t.timely>=c.timely};
}

export function comparePacked(t,c){
  assert.equal(t.length,c.length);
  let paired=0,identical=0,pairedTargetLoss=0,targetDelta=0;
  for(let i=0;i<t.length;i++){
    targetDelta+=Number(t[i].Target)-Number(c[i].Target);
    if(!t[i].Digest||!c[i].Digest)continue;
    paired++;
    identical+=Number(t[i].Digest===c[i].Digest);
    pairedTargetLoss+=Number(c[i].Target&&!t[i].Target);
  }
  return {paired,identical,targetDelta,pairedTargetLoss};
}

export function compareScope(t,c){
  assert.equal(t.length,c.length);
  const out={sameSnapshot:0,samePrefix:0,matched:0,matchingPackets:0,targetLoss:0,targetGain:0,
    mismatchedPrefix:0,mismatchedRuntime:0,mismatchedOther:0};
  for(let i=0;i<t.length;i++){
    const a=t[i],b=c[i];
    if(!a.Digest||!b.Digest)continue;
    const same=snapshotKeys.every(k=>a.Snapshot[k]===b.Snapshot[k]);
    out.sameSnapshot+=Number(same);
    if(a.Prefix!==b.Prefix){out.mismatchedPrefix++;continue;}
    out.samePrefix++;
    if(!same){
      if(snapshotKeys.slice(1).every(k=>a.Snapshot[k]===b.Snapshot[k]))out.mismatchedRuntime++;
      else out.mismatchedOther++;
      continue;
    }
    out.matched++;
    out.matchingPackets+=Number(a.Digest===b.Digest);
    out.targetLoss+=Number(b.Target&&!a.Target);
    out.targetGain+=Number(a.Target&&!b.Target);
  }
  return out;
}

if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  const dir=process.argv[2]??'.';
  const binding=join(dir,'binding.txt');
  const guard=existsSync(binding)?readFileSync(binding,'utf8'):gunzipSync(readFileSync(binding+'.gz')).toString();
  assert.match(guard,/--- PASS: TestLabSplitJournalBoundReceipt/);
  assert.match(guard,/\nPASS\n/);
  const waves=['ordinary','race'].flatMap(build=>{
    const p=join(dir,build+'.txt');
    return read(existsSync(p)?readFileSync(p,'utf8'):gunzipSync(readFileSync(p+'.gz')).toString(),build);
  });
  const pairs=waves.filter(w=>w.arm==='SQLite').map(t=>{
    const c=waves.find(w=>w.arm==='Native'&&w.build===t.build&&w.round===t.round);
    return {...comparePair(t,c),scope:compareScope(t.packets,c.packets)};
  });
  const ordinary=pairs.filter(p=>p.build==='ordinary');
  const passComponent=ordinary.every(p=>p.component)&&ordinary.some(p=>p.auditDelta>0);
  const matchedCoverage=ordinary.reduce((n,p)=>n+p.scope.matched,0)/(ordinary.length*100);
  console.log(JSON.stringify({waves,pairs,passComponent,matchedCoverage,matchedUnderpowered:matchedCoverage<.5},null,2));
}
