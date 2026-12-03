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
assert.equal(rows.length,8);
const suffix=['boot','asof-boot','large-boot','large-asof-boot'],names=['small','smallAsOf','large','largeAsOf'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const foreground=['capture','recall','audit'];
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=xs=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.99)-1];
const metricKeys=['Builds','Filtered','Updates','Fallbacks','BuildNS','UpdateNS'];
const waves={},digest={};
for(const [i,r] of rows.entries()){
  const seed=i<4?208593690:1469792172,k=i<4?i:7-i,n=k>=2?960:320,asof=k%2===1;
  assert.equal(r.Seed,seed);
  assert.equal(r.Policy,'fast-wake-pair-flat-'+suffix[k]);
  assert.ok(r.Prefill===n&&!r.Profile&&r.CadenceMS===50&&r.Archives===0&&!r.AfterIdle.enabled);
  assert.ok(r.Checkpoint.Offer===18250e6&&!r.Checkpoint.Published);
  assert.deepEqual(r.HeavyNegative,{backfill:true,retired:true});
  assert.equal(r.Replayed,960);
  assert.ok(nn(r.SpawnNS)&&nn(r.ReadyNS-r.SpawnNS)&&nn(r.FreshNS-r.ReadyNS));
  for(const p of [r.NativeBefore,r.NativeAfter]){
    assert.ok(p.Kind.toLowerCase()==='flat'&&p.Rows===960+n&&p.Eligible===n*.75);
    assert.match(p.Digest,/^[a-f0-9]{64}$/);
    digest[n]??=p.Digest;
    assert.equal(p.Digest,digest[n],'mismatched vectors or cutoff');
    assert.ok(nn(p.HistoricExact)&&p.HistoricExact<=12&&nn(p.LiveExact)&&p.LiveExact<=12);
    assert.ok(metricKeys.every(key=>nn(p.FlatAsOf[key])),'missing view accounting');
    if(!asof)assert.ok(metricKeys.every(key=>p.FlatAsOf[key]===0),'control used candidate');
  }
  const service={};
  assert.equal(r.Offers.length,3688);
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
    let late=0,delivered=0;
    const ages=[],statuses={};
    for(const [j,o] of xs.entries()){
      const b=Math.floor(j/count),m=j%count,burst=b%2===1;
      const tick=op==='capture'?(burst?Math.floor(m/4)*100+m%4*2:m*25)
        :op==='recall'?(burst?Math.floor(m/10)*100+m%10*2:m*10)+1
        :op==='audit'?Math.floor(m/3)*250+3:m*500+495;
      assert.equal(o.Offer,(b*6000+tick)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      assert.ok(Number.isInteger(o.Code)&&o.Code>=100&&o.Code<600);
      const age=o.Done-o.Offer;ages.push(age);
      if(o.Code!==200||age>budget*1e6)late++;
      if(o.Code===200){
        delivered++;
        if(op==='recall'||op==='audit')assert.ok(o.Journal);
      }else statuses[o.Code]=(statuses[o.Code]??0)+1;
    }
    service[op]={p99NS:p99(ages),late,delivered,statuses};
  }
  assert.equal(service.capture.delivered,960);
  assert.ok(r.LiveJournals>=service.recall.delivered+service.audit.delivered+2);
  const q=r.Background,done=q.LabCompleteAgeNS??[];
  assert.ok(q.enabled&&q.capacity===8&&q.LabGraphHits>=service.recall.delivered+service.audit.delivered);
  assert.ok(done.every(nn)&&q.completed_total===done.length);
  const nominations=q.enqueued_total+q.dropped_total+q.deduplicated_total;
  assert.ok(nn(nominations)&&nominations<=service.recall.delivered+service.audit.delivered+1);
  (waves[seed]??={})[names[k]]={service,freshNS:r.FreshNS,
    quality:[r.NativeBefore,r.NativeAfter].every(p=>p.HistoricExact===12&&p.LiveExact===12),
    pre:r.NativeBefore.FlatAsOf,post:r.NativeAfter.FlatAsOf,
    worker:{nominations,timely:done.filter(x=>x<=1e9).length,failed:q.failed_total}};
}
function compare(x,y){
  const serving=Object.fromEntries(foreground.map(k=>[k,y.service[k].p99NS<=1.05*x.service[k].p99NS
    &&y.service[k].late<=x.service[k].late]));
  const exercised=y.pre.Filtered>=288&&y.pre.Updates>0&&y.pre.Builds>0&&y.pre.Fallbacks===0;
  const worker=y.worker.failed===0&&y.worker.timely>=.95*x.worker.timely;
  const relative=exercised&&worker&&x.quality&&y.quality&&Object.values(serving).every(Boolean);
  return {serving,exercised,worker,relative,
    historical:relative&&y.service.audit.p99NS<=.95*x.service.audit.p99NS,
    absolute:exercised&&y.quality&&y.freshNS<=1e8&&foreground.every(k=>y.service[k].late===0)};
}
const gates=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,
  {small:compare(w.small,w.smallAsOf),large:compare(w.large,w.largeAsOf)}]));
console.log(JSON.stringify({digest,waves,gates,repeatable:Object.fromEntries(['small','large'].map(k=>
  [k,Object.values(gates).every(g=>g[k].historical)]))},null,2));
