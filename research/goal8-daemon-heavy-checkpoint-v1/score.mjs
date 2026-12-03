import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
for(const [file,name] of [['controls.txt','AuditWakeBudget'],['graph-controls.txt','DaemonGraphPair'],
  ['checkpoint-controls.txt','NativeCheckpoint']]){
  assert.match(readFileSync(join(dir,file),'utf8'),new RegExp('^--- PASS: TestResearch'+name+' \\(','m'));
}
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,4);
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const foreground=['capture','recall','audit'];
const ms=1e6,nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=xs=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.99)-1];
const waves={};
let digest;
for(const [i,r] of rows.entries()){
  const seed=i<2?208593690:1469792172,publish=i===1||i===2;
  assert.equal(r.Seed,seed);
  assert.equal(r.Policy,'fast-wake-pair-flat-large-'+(publish?'checkpoint-':'')+'boot');
  assert.equal(r.Prefill,960);
  assert.ok(r.Profile===false&&r.CadenceMS===50&&r.Archives===0&&r.AfterIdle.enabled===false);
  assert.equal(r.Offers.length,3688);
  assert.equal(r.Replayed,960);
  assert.deepEqual(r.HeavyNegative,{backfill:true,retired:true});
  for(const p of [r.NativeBefore,r.NativeAfter]){
    assert.ok(p.Kind.toLowerCase()==='flat'&&p.Rows===1920&&p.Eligible===720);
    assert.equal(p.HistoricExact,12);
    assert.equal(p.LiveExact,12);
    assert.match(p.Digest,/^[0-9a-f]{64}$/);
    digest??=p.Digest;
    assert.equal(p.Digest,digest,'corpus mismatch');
  }
  const c=r.Checkpoint;
  assert.equal(c.Published,publish);
  assert.equal(c.Offer,18250*ms);
  assert.ok(nn(c.Start-c.Offer)&&nn(c.Done-c.Start)&&nn(c.Snapshot.runtime_version)&&c.Snapshot.runtime_version>0);
  const service={};
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
    const ages=[],statuses={};
    let delivered=0,late=0,near=0,nearLate=0;
    for(const [j,o] of xs.entries()){
      const b=Math.floor(j/count),n=j%count,burst=b%2===1;
      const tick=op==='capture'?(burst?Math.floor(n/4)*100+n%4*2:n*25)
        :op==='recall'?(burst?Math.floor(n/10)*100+n%10*2:n*10)+1
        :op==='audit'?Math.floor(n/3)*250+3:n*500+495;
      assert.equal(o.Offer,(b*6000+tick)*ms,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      assert.ok(Number.isInteger(o.Code)&&o.Code>=100&&o.Code<600);
      const age=o.Done-o.Offer,miss=o.Code!==200||age>budget*ms;
      ages.push(age);
      if(o.Code===200){
        delivered++;
        if(op==='recall'||op==='audit')assert.ok(o.Journal);
      }else statuses[o.Code]=(statuses[o.Code]??0)+1;
      if(miss)late++;
      if(Math.abs(o.Offer-c.Offer)<=250*ms){near++;if(miss)nearLate++;}
    }
    service[op]={delivered,late,p99NS:p99(ages),statuses,near,nearLate};
  }
  assert.equal(service.capture.delivered,r.Replayed);
  assert.ok(r.LiveJournals>=service.recall.delivered+service.audit.delivered+2);
  const q=r.Background,done=q.LabCompleteAgeNS??[],claimed=q.LabDispatchAgeNS??[];
  assert.ok(q.enabled&&q.capacity===8&&q.LabGraphHits>=service.recall.delivered+service.audit.delivered);
  assert.ok(done.every(nn)&&claimed.every(nn));
  assert.equal(done.length,q.completed_total);
  assert.equal(claimed.length,q.completed_total+q.failed_total+q.stale_total+q.running);
  assert.ok(q.LabWakeStarts<=claimed.length&&claimed.length<=q.LabTicks);
  const nominations=q.enqueued_total+q.dropped_total+q.deduplicated_total;
  assert.ok(nn(nominations)&&nominations<=service.recall.delivered+service.audit.delivered+1);
  const m=r.BootStages,marks=['native_begin','native_end','capture_enter','capture_queued','capture_pickup',
    'group_tx_begin','tx_index_prepare','tx_index_build','tx_storage_begin','tx_storage_durable','group_tx_end',
    'group_publish','capture_durable'];
  assert.ok(marks.every((x,i)=>nn(m[x])&&(i===0||m[x]>=m[marks[i-1]])),'invalid startup trace');
  assert.ok(nn(r.SpawnNS)&&nn(r.ReadyNS-r.SpawnNS)&&nn(r.FreshNS-r.ReadyNS));
  assert.ok(m.capture_durable<=r.FreshNS&&m.capture_durable-m.capture_enter<=r.FreshNS-r.ReadyNS);
  (waves[seed]??={})[publish?'checkpoint':'observe']={service,checkpoint:{snapshot:c.Snapshot,
    wallNS:c.Done-c.Offer,serviceNS:c.Done-c.Start},freshNS:r.FreshNS,nativeOpenNS:m.native_end-m.native_begin,
    worker:{nominations,timely:done.filter(x=>x<=1e9).length,completed:done.length,failed:q.failed_total}};
}
function compare({observe:o,checkpoint:c}){
  const sameCut=JSON.stringify(o.checkpoint.snapshot)===JSON.stringify(c.checkpoint.snapshot);
  const request=c.checkpoint.wallNS<=100*ms;
  const restart=c.freshNS<=100*ms;
  const worker=c.worker.failed===0&&c.worker.timely>=.95*o.worker.timely;
  const relative=Object.fromEntries(foreground.map(k=>[k,c.service[k].late<=o.service[k].late
    &&c.service[k].p99NS<=1.05*o.service[k].p99NS]));
  const absolute=foreground.every(k=>c.service[k].late===0);
  return {sameCut,request,restart,worker,relative,absolute,
    joint:sameCut&&request&&restart&&worker&&absolute&&Object.values(relative).every(Boolean)};
}
console.log(JSON.stringify({digest,waves,gates:Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,compare(z)]))},null,2));
