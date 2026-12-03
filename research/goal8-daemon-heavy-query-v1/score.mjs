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
const modes=['fast-wake-pair-boot','fast-wake-pair-flat-boot','fast-wake-pair-large-boot','fast-wake-pair-flat-large-boot'];
const role=['smallHnsw','smallFlat','largeHnsw','largeFlat'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const ops=['capture','recall','audit'], nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=xs=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.99)-1];
const waves={},digests={};
for(const [i,r] of rows.entries()){
  const k=i<4?i:7-i,seed=i<4?208593690:1469792172,mode=modes[k],name=role[k];
  const n=mode.includes('large')?960:320,flat=mode.includes('flat');
  assert.equal(r.Seed,seed);assert.equal(r.Policy,mode);assert.equal(r.Prefill,n);
  assert.equal(r.Profile,false);assert.equal(r.CadenceMS,50);assert.equal(r.Archives,0);assert.equal(r.AfterIdle.enabled,false);
  assert.ok(nn(r.SpawnNS)&&nn(r.ReadyNS)&&nn(r.FreshNS)&&r.SpawnNS<=r.ReadyNS&&r.ReadyNS<=r.FreshNS);
  assert.equal(r.Offers.length,3688);
  assert.equal(r.Checkpoint.Offer,18250e6);
  assert.equal(r.Checkpoint.Published,false);
  assert.ok(nn(r.Checkpoint.Start-r.Checkpoint.Offer)&&nn(r.Checkpoint.Done-r.Checkpoint.Start));
  assert.deepEqual(r.HeavyNegative,{backfill:true,retired:true});
  for(const p of [r.NativeBefore,r.NativeAfter]){
    assert.equal(p.Kind.toLowerCase(),flat?'flat':'hnsw');
    assert.equal(p.Rows,960+n);assert.equal(p.Eligible,n*.75);
    assert.ok(nn(p.Distinct)&&p.Distinct>=32&&p.Distinct<=p.Rows);
    assert.match(p.Digest,/^[0-9a-f]{64}$/);digests[n]??=p.Digest;
    assert.equal(p.Digest,digests[n],'recovered vector corpus differs');
    assert.ok(nn(p.HistoricExact)&&p.HistoricExact<=12&&nn(p.LiveExact)&&p.LiveExact<=12&&Number.isFinite(p.MaxDeficit));
  }
  const service={};
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
    const ages=[],deliveredAges=[],errors={};
    let late=0,served=0,lateDelivered=0;
    for(const [idx,o] of xs.entries()){
      const b=Math.floor(idx/count),j=idx%count,burst=b%2===1;
      const expected=op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
        :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
        :op==='audit'?Math.floor(j/3)*250+3:j*500+495;
      assert.equal(o.Offer,(b*6000+expected)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      const age=o.Done-o.Offer;ages.push(age);
      if(o.Code===200){
        served++;deliveredAges.push(age);
        if(op==='recall'||op==='audit')assert.ok(o.Journal);
        if(age>budget*1e6)lateDelivered++;
      }else errors[o.Code]=(errors[o.Code]??0)+1;
      if(o.Code!==200||age>budget*1e6)late++;
    }
    service[op]={served,late,lateDelivered,statusFailures:errors,p99NS:p99(ages),p99DeliveredNS:served?p99(deliveredAges):null};
  }
  assert.equal(service.capture.served,r.Replayed);
  assert.equal(r.Replayed,960);
  // A journal can be durable even if its client did not receive the reply;
  // the offline daemon check independently proves every returned ID exists.
  assert.ok(r.LiveJournals>=service.recall.served+service.audit.served+2);
  const q=r.Background,done=q.LabCompleteAgeNS??[],claimed=q.LabDispatchAgeNS??[];
  assert.ok(q.enabled&&q.capacity===8&&q.LabGraphHits>=service.recall.served+service.audit.served);
  assert.equal(done.length,q.completed_total);
  assert.equal(claimed.length,q.completed_total+q.failed_total+q.stale_total+q.running);
  assert.ok(q.LabWakeStarts<=claimed.length&&claimed.length<=q.LabTicks);
  const nominations=q.enqueued_total+q.dropped_total+q.deduplicated_total;
  assert.ok(nominations<=service.recall.served+service.audit.served+1);
  const m=r.BootStages;
  const marks=['native_begin','native_end','capture_enter','capture_queued','capture_pickup','group_tx_begin',
    'tx_index_prepare','tx_index_build','tx_storage_begin','tx_storage_durable','group_tx_end','group_publish','capture_durable'];
  assert.ok(marks.every((x,i)=>nn(m[x])&&(i===0||m[x]>=m[marks[i-1]])),'invalid startup trace');
  assert.ok(m.capture_durable<=r.FreshNS&&m.capture_durable-m.capture_enter<=r.FreshNS-r.ReadyNS);
  (waves[seed]??={})[name]={prefill:n,service,replayed:r.Replayed,journals:r.LiveJournals,
    readyNS:r.ReadyNS,freshNS:r.FreshNS,phase:{nativeOpenNS:m.native_end-m.native_begin,captureNS:m.capture_durable-m.capture_enter,
      fallbackNS:m.tx_storage_begin-m.tx_index_build,deltaNS:m.tx_index_build-m.tx_index_prepare},
    pre:r.NativeBefore,post:r.NativeAfter,worker:{nominations,completed:done.length,timely:done.filter(x=>x<=1e9).length,
      stale:q.stale_total,failed:q.failed_total,dropped:q.dropped_total}};
}
function compare(h,f){
  const serving=Object.fromEntries(ops.map(k=>[k,f.service[k].late<=h.service[k].late&&f.service[k].p99NS<=1.05*h.service[k].p99NS]));
  const quality=[f.pre,f.post].every(x=>x.HistoricExact===12&&x.LiveExact===12);
  const worker=f.worker.failed===0&&f.worker.timely>=.95*h.worker.timely;
  return {serving,quality,worker,restart:f.freshNS<=1e8,
    relative:quality&&worker&&Object.values(serving).every(Boolean),
    absolute:quality&&f.freshNS<=1e8&&ops.every(k=>f.service[k].late===0)};
}
console.log(JSON.stringify({waves,gates:Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,{
  small:compare(z.smallHnsw,z.smallFlat),large:compare(z.largeHnsw,z.largeFlat)
}]))},null,2));
