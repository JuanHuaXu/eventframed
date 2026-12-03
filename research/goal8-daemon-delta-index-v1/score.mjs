import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
for(const [file,pattern] of [
  ['controls.txt',/^--- PASS: TestResearchAuditWakeBudget \(/m],
  ['graph-controls.txt',/^--- PASS: TestResearchDaemonGraphPair \(/m],
  ['checkpoint-controls.txt',/^--- PASS: TestResearchNativeCheckpoint \(/m]
])assert.match(readFileSync(join(dir,file),'utf8'),pattern);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const modes=['fast-wake-pair-boot','fast-wake-pair-flat-boot','fast-wake-pair-checkpoint-boot','fast-wake-pair-flat-checkpoint-boot'];
const roles=['hnsw','flat','hnswCheckpoint','flatCheckpoint'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const ops=['capture','recall','audit'],nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.99)-1];
const stamps=['main','store_begin','native_begin','native_end','generation_begin','generation_end','store_end',
  'rank_begin','rank_end','service_begin','service_end','prime_begin','listen_begin','listen_end',
  'capture_enter','capture_submit','capture_queued','capture_pickup','capture_store_locked','group_tx_begin',
  'tx_state_begin','tx_index_prepare','tx_index_build','tx_storage_begin','wal_append_begin','wal_append_end','wal_sync_end',
  'auto_checkpoint_begin','auto_checkpoint_end','tx_storage_durable','tx_publish_end','group_tx_end',
  'group_publish','capture_reply','capture_durable'];
const waves={};
let digest;
for(const [idx,r] of rows.entries()){
  const q=idx<4?idx:7-idx, seed=idx<4?208593690:1469792172,mode=modes[q],role=roles[q];
  const flat=mode.includes('flat'),published=mode.includes('checkpoint');
  assert.equal(r.Seed,seed);assert.equal(r.Policy,mode);assert.equal(r.Profile,false);
  assert.equal(r.CadenceMS,50);assert.equal(r.Archives,0);assert.equal(r.AfterIdle.enabled,false);
  assert.equal(r.Replayed,960);assert.equal(r.Offers.length,3688);
  assert.ok(nn(r.SpawnNS)&&nn(r.ReadyNS)&&nn(r.FreshNS)&&r.SpawnNS<=r.ReadyNS&&r.ReadyNS<=r.FreshNS);
  const c=r.Checkpoint;
  assert.equal(c.Offer,18250e6,'retimed native request');
  assert.equal(c.Published,published);
  assert.ok(nn(c.Start-c.Offer)&&nn(c.Done-c.Start)&&c.Snapshot.runtime_version>=650&&c.Snapshot.runtime_version<960);
  for(const p of [r.NativeBefore,r.NativeAfter]){
    assert.equal(p.Kind.toLowerCase(),flat?'flat':'hnsw');
    assert.equal(p.Rows,960);assert.equal(p.Eligible,720);
    assert.ok(nn(p.Distinct)&&p.Distinct>=32&&p.Distinct<=p.Rows,'oracle lacks vector diversity');
    assert.match(p.Digest,/^[0-9a-f]{64}$/);
    digest??=p.Digest;
    assert.equal(p.Digest,digest,'recovered oracle corpus differs');
    assert.ok(nn(p.DurationNS)&&Number.isFinite(p.MaxDeficit)&&p.MaxDeficit>=0);
    assert.ok(nn(p.HistoricExact)&&p.HistoricExact<=12&&nn(p.LiveExact)&&p.LiveExact<=12);
  }
  const serving={};
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
    const times=[];
    let late=0,delivered=0;
    for(const [i,o] of xs.entries()){
      const b=Math.floor(i/count),j=i%count,burst=b%2===1;
      const expected=op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
        :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
        :op==='audit'?Math.floor(j/3)*250+3:j*500+495;
      assert.equal(o.Offer,(b*6000+expected)*1e6,'retimed foreground offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      const age=o.Done-o.Offer;times.push(age);
      if(o.Code===200){
        delivered++;
        if(op==='recall'||op==='audit')assert.ok(o.Journal&&o.Probe===null);
      }
      if(o.Code!==200||age>budget*1e6)late++;
    }
    serving[op]={delivered,late,p99NS:p99(times)};
  }
  assert.equal(serving.capture.delivered,r.Replayed);
  assert.equal(r.LiveJournals,serving.recall.delivered+serving.audit.delivered+2);
  const m=r.BootStages;
  assert.ok(stamps.every((k,i)=>nn(m[k])&&(i===0||m[k]>=m[stamps[i-1]])),'invalid write chronology');
  assert.ok(m.listen_end<=r.ReadyNS&&m.capture_durable<=r.FreshNS);
  const phase={nativeOpen:m.native_end-m.native_begin,genOpen:m.generation_end-m.generation_begin,
    handler:m.capture_durable-m.capture_enter,fallback:m.tx_storage_begin-m.tx_index_build,
    delta:m.tx_index_build-m.tx_index_prepare,walSync:m.wal_sync_end-m.wal_append_end};
  assert.ok(phase.handler<=r.FreshNS-r.ReadyNS);
  const z=r.Background,starts=z.LabDispatchAgeNS??[],complete=z.LabCompleteAgeNS??[];
  const nominated=z.enqueued_total+z.dropped_total+z.deduplicated_total;
  assert.equal(nominated,serving.recall.delivered+serving.audit.delivered+1);
  assert.ok(z.enabled&&z.capacity===8&&z.LabGraphHits>=r.LiveJournals-1&&z.LabWakeStarts>0&&z.LabWakeStarts<=starts.length&&starts.length<=z.LabTicks);
  assert.equal(complete.length,z.completed_total);
  assert.equal(starts.length,complete.length+z.stale_total+z.failed_total+z.running);
  (waves[seed]??={})[role]={serving,phase,replayed:r.Replayed,journals:r.LiveJournals,readyNS:r.ReadyNS,freshNS:r.FreshNS,
    requestNS:c.Done-c.Offer,pre:r.NativeBefore,post:r.NativeAfter,nominated,timely:complete.filter(n=>n<=1e9).length,workerErrors:z.failed_total};
}
function compare(h,f){
  const nonHarm=Object.fromEntries(ops.map(k=>[k,f.serving[k].late<=h.serving[k].late&&f.serving[k].p99NS<=1.05*h.serving[k].p99NS]));
  const quality=[f.pre,f.post].every(o=>o.HistoricExact===12&&o.LiveExact===12);
  const worker=f.workerErrors===0&&f.timely>=.95*h.timely;
  return {nonHarm,quality,worker,restart:f.freshNS<=1e8,maintenance:f.requestNS<=1e8,
    relative:quality&&worker&&f.requestNS<=1e8&&Object.values(nonHarm).every(Boolean),
    absolute:quality&&f.freshNS<=1e8&&f.requestNS<=1e8&&ops.every(k=>f.serving[k].late===0)};
}
console.log(JSON.stringify({waves,gates:Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,{
  ordinary:compare(z.hnsw,z.flat),checkpoint:compare(z.hnswCheckpoint,z.flatCheckpoint)
}]))},null,2));
