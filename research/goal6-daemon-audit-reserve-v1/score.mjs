import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const schedule=process.argv[3]?await import(pathToFileURL(resolve(process.argv[3])).href):null;
const seeds=schedule?.seeds??[208593690,1469792172];
assert.ok(seeds.length===2&&seeds.every(Number.isSafeInteger)&&seeds[0]!==seeds[1]);
for(const [file,name] of [['controls.txt','AuditWakeBudget'],['graph-controls.txt','DaemonGraphPair'],
  ['checkpoint-controls.txt','NativeCheckpoint']]){
  assert.match(readFileSync(join(dir,file),'utf8'),new RegExp('^--- PASS: TestResearch'+name+' \\(','m'));
}
assert.match(readFileSync(join(dir,'controls.txt'),'utf8'),/PASS: TestResearchAuditWakeBudget\/reserved_lane/);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const suffix=schedule?.suffix??['asof-boot','asof-reserve-boot','large-asof-boot','large-asof-reserve-boot'];
const names=schedule?.names??['small','smallReserve','large','largeReserve'];
assert.ok(suffix.length===4&&new Set(suffix).size===4&&names.length===4&&new Set(names).size===4);
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const foreground=['capture','recall','audit'];
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const p99=xs=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.99)-1];
const waves={},digest={};
for(const [i,r] of rows.entries()){
  const seed=seeds[i<4?0:1],k=i<4?i:7-i,n=schedule?.prefill?.(k)??(k>=2?960:320);
  assert.equal(r.Seed,seed,'unexpected schedule seed');
  assert.equal(r.Policy,'fast-wake-pair-flat-'+suffix[k]);
  assert.ok(r.Prefill===n&&r.Profile===Boolean(schedule?.profile?.(k))&&r.CadenceMS===50&&r.Archives===0&&!r.AfterIdle.enabled);
  assert.ok(r.Checkpoint.Offer===18250e6&&r.Checkpoint.Published===Boolean(schedule?.checkpoint?.(k)));
  assert.deepEqual(r.HeavyNegative,{backfill:true,retired:true});
  assert.equal(r.Replayed,960);
  assert.ok(nn(r.SpawnNS)&&nn(r.ReadyNS-r.SpawnNS)&&nn(r.FreshNS-r.ReadyNS));
  for(const p of [r.NativeBefore,r.NativeAfter]){
    assert.ok(p.Kind.toLowerCase()==='flat'&&p.Rows===960+n&&p.Eligible===n*.75);
    assert.match(p.Digest,/^[a-f0-9]{64}$/);
    digest[n]??=p.Digest;
    assert.equal(p.Digest,digest[n],'corpus differs');
    assert.ok(p.HistoricExact===12&&p.LiveExact===12);
  }
  if(schedule?.verifySearch)schedule.verifySearch(r,k);
  else assert.ok(r.NativeBefore.FlatAsOf.Filtered>=288&&r.NativeBefore.FlatAsOf.Fallbacks===0);
  assert.equal(r.Offers.length,3688);
  const service={},blockMisses={};
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
    let late=0,delivered=0;
    const ages=[];
    const misses=[0,0,0,0];
    for(const [j,o] of xs.entries()){
      const b=Math.floor(j/count),m=j%count,burst=(b+seed%2)%2===1;
      const tick=schedule?schedule.tick(seed,b,m,op,k):op==='capture'?(burst?Math.floor(m/4)*100+m%4*2:m*25)
        :op==='recall'?(burst?Math.floor(m/10)*100+m%10*2:m*10)+1
        :op==='audit'?Math.floor(m/3)*250+3:m*500+495;
      assert.equal(o.Offer,(b*6000+tick)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      assert.ok(Number.isInteger(o.Code)&&o.Code>=100&&o.Code<600);
      const age=o.Done-o.Offer;ages.push(age);
      if(o.Code!==200||age>budget*1e6){late++;misses[b]++;}
      if(o.Code===200){
        delivered++;
        if(op==='recall'||op==='audit')assert.ok(o.Journal);
      }
    }
    service[op]={p99NS:p99(ages),late,delivered};
    blockMisses[op]=misses;
  }
  assert.equal(service.capture.delivered,960);
  assert.ok(r.LiveJournals>=service.recall.delivered+service.audit.delivered+2);
  const q=r.Background,dispatch=q.LabDispatchAgeNS??[],done=q.LabCompleteAgeNS??[];
  const c=q.LabAuditCohorts;
  assert.ok(q.enabled&&q.capacity===8&&q.queue_depth<=8&&q.running<=1);
  assert.equal(c.length,2);
  for(const a of c){
    assert.ok(Object.values(a).every(nn));
    assert.equal(a.Nominated,a.Accepted+a.Dropped+a.Dedup,'cohort nomination accounting');
    assert.ok(a.Timely<=a.Completed);
  }
  const total=k=>c[0][k]+c[1][k];
  for(const [field,key] of [['enqueued_total','Accepted'],['completed_total','Completed'],['failed_total','Failed'],
    ['stale_total','Stale'],['dropped_total','Dropped'],['deduplicated_total','Dedup']]){
    assert.equal(q[field],total(key),'cohort outcome accounting');
  }
  assert.ok(total('Nominated')<=service.recall.delivered+service.audit.delivered+1);
  assert.ok(c[1].Nominated>0&&c[0].Nominated>0);
  const accounted=total('Completed')+total('Stale')+total('Failed')+q.running;
  assert.equal(dispatch.length,accounted);
  // Sampling can land between a take and execute's running marker.
  assert.ok(total('Accepted')-accounted-q.queue_depth>=0&&total('Accepted')-accounted-q.queue_depth<=1);
  assert.ok(dispatch.length<=q.LabTicks&&q.LabWakeStarts<=dispatch.length);
  assert.ok(done.every(nn)&&dispatch.every(nn));
  assert.equal(done.length,total('Completed'));
  assert.equal(done.filter(x=>x<=1e9).length,total('Timely'),'deadline accounting');
  (waves[seed]??={})[names[k]]={service,freshNS:r.FreshNS,...(schedule?{blockMisses}:{}),
    ...(schedule?.measure?{[schedule.measureKey??'owner']:schedule.measure(r,k)}:{}),
    worker:{capacity:q.capacity,ticks:q.LabTicks,
    busyTicks:q.LabBusyTicks,wakeStarts:q.LabWakeStarts,dispatches:dispatch.length,pending:q.queue_depth,
    cohorts:{ordinary:c[0],earlier:c[1]},timely:total('Timely'),stale:total('Stale'),failed:total('Failed')}};
}
function compare(x,y){
  const serving=Object.fromEntries(foreground.map(k=>[k,y.service[k].p99NS<=1.05*x.service[k].p99NS
    &&y.service[k].late<=x.service[k].late]));
  const l=x.worker.cohorts,r=y.worker.cohorts;
  const gains={total:y.worker.timely>=1.25*x.worker.timely,
    earlier:r.earlier.Timely>=l.earlier.Timely+25,ordinary:r.ordinary.Timely>=.95*l.ordinary.Timely};
  const relative=Object.values(serving).every(Boolean)&&Object.values(gains).every(Boolean)&&y.worker.failed===0;
  return {serving,gains,relative,absolute:y.freshNS<=1e8&&foreground.every(k=>y.service[k].late===0)};
}
function reserveComparison(){
  const gates=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,
    {small:compare(w.small,w.smallReserve),large:compare(w.large,w.largeReserve)}]));
  return {gates,repeatable:Object.fromEntries(['small','large'].map(k=>
    [k,Object.values(gates).every(g=>g[k].relative)]))};
}
console.log(JSON.stringify({digest,waves,...(schedule?.summarize??reserveComparison)(waves)},null,2));
