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
const suffix=['boot','trace-boot','checkpoint-boot','checkpoint-trace-boot'];
const names=['observe','observeTrace','checkpoint','checkpointTrace'];
const tiers={capture:[240,100],recall:[600,100],audit:[72,20],rotate:[10,100]};
const nn=n=>Number.isSafeInteger(n)&&n>=0, sum=xs=>xs.reduce((a,b)=>a+b,0);
const percentile=(xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(q*xs.length)-1]:null;

function phases(o){
  const p=o.Probe.Server;
  const store={eventFence:p.EventFence,collectionLookup:p.CollectionLookup,liveLookup:p.LiveLookup,
    native:p.NativeSearch,decodeEligible:p.DecodeEligible};
  const storeOther=p.StoreSearch-sum(Object.values(store)),nominationOther=p.Search-p.StoreSearch;
  assert.ok(p.Attempts>=1&&p.StoreSearches>=1&&p.NativeSearches>=p.StoreSearches);
  if(o.Code===200)assert.equal(p.Expansions,p.NativeSearches-p.StoreSearches);
  let receiptFence=0,receiptStripe=0,commit=0,journalQueue=0;
  for(const j of o.Probe.Journals??[]){
    if(j.writer){
      assert.ok(j.enter<=j.encoded&&j.encoded<=j.stripe&&j.stripe<=j.writer&&j.writer<=j.return);
      receiptFence+=j.writer-j.stripe;
      receiptStripe+=j.stripe-j.encoded;
    }
    commit+=j.journal_commit_ns??0;
    journalQueue+=j.journal_queue_ns??0;
  }
  const receiptOther=p.Receipt-receiptFence-receiptStripe-commit-journalQueue;
  const svcOther=p.Service-p.Search-p.Model-p.Rank-p.Receipt-p.Pack;
  const httpOther=p.HTTP-p.Decode-p.Service-p.Encode;
  const exclusive={...store,storeOther,nominationOther,model:p.Model,rank:p.Rank,pack:p.Pack,
    receiptFence,receiptStripe,commit,journalQueue,receiptOther,svcOther,httpOther,
    decode:p.Decode,encode:p.Encode,dispatch:o.Start-o.Offer,
    clientOutside:o.ClientNS-p.HTTP,responseCheck:o.Done-o.Start-o.ClientNS};
  assert.ok(Object.values(exclusive).every(nn),'overlapping durations');
  assert.equal(sum(Object.values(exclusive)),o.Done-o.Offer);
  const groups={search:p.Search,modelRankPack:p.Model+p.Rank+p.Pack,receipt:p.Receipt,
    unassigned:o.Done-o.Offer-p.Search-p.Model-p.Rank-p.Pack-p.Receipt};
  return {id:o.ID,offer:o.Offer,status:o.Code,age:o.Done-o.Offer,groups,exclusive,
    graphRead:p.GraphRead,snapshotRead:p.SnapshotRead,attempts:p.Attempts,scans:p.NativeSearches,expansions:p.Expansions};
}

function histogram(xs,key){
  const h={};
  for(const x of xs)h[x[key]]=(h[x[key]]??0)+1;
  return h;
}
function summarize(xs){
  if(!xs.length)return {n:0};
  const med=keys=>Object.fromEntries(Object.keys(xs[0][keys]).map(k=>[k,percentile(xs.map(x=>x[keys][k]),.5)]));
  const fences=x=>x.exclusive.eventFence+x.exclusive.receiptFence;
  return {n:xs.length,medianNS:percentile(xs.map(x=>x.age),.5),groupsMedian:med('groups'),
    exclusiveMedian:med('exclusive'),scans:histogram(xs,'scans'),expansions:histogram(xs,'expansions'),
    combinedFenceMedianNS:percentile(xs.map(fences),.5),
    combinedFenceGreaterThanNative:xs.filter(x=>fences(x)>x.exclusive.native).length,
    retries:histogram(xs,'attempts')};
}
const waves={};
let digest;
for(const [i,r] of rows.entries()){
  const seed=i<4?208593690:1469792172,k=i<4?i:7-i,profile=k%2===1,publish=k>=2;
  assert.equal(r.Seed,seed);
  assert.equal(r.Policy,'fast-wake-pair-flat-large-'+suffix[k]);
  assert.ok(r.Prefill===960&&r.Profile===profile&&r.CadenceMS===50&&r.Archives===0&&!r.AfterIdle.enabled);
  assert.equal(r.Checkpoint.Published,publish);
  assert.equal(r.Checkpoint.Offer,18250e6);
  assert.ok(nn(r.Checkpoint.Start-r.Checkpoint.Offer)&&nn(r.Checkpoint.Done-r.Checkpoint.Start));
  assert.deepEqual(r.HeavyNegative,{backfill:true,retired:true});
  assert.equal(r.Replayed,960);
  assert.ok(nn(r.SpawnNS)&&nn(r.ReadyNS-r.SpawnNS)&&nn(r.FreshNS-r.ReadyNS));
  for(const p of [r.NativeBefore,r.NativeAfter]){
    assert.ok(p.Kind.toLowerCase()==='flat'&&p.Rows===1920&&p.Eligible===720);
    assert.ok(p.HistoricExact===12&&p.LiveExact===12);
    assert.match(p.Digest,/^[0-9a-f]{64}$/);digest??=p.Digest;
    assert.equal(p.Digest,digest,'corpus mismatch');
  }
  const service={},trace=[];
  assert.equal(r.Offers.length,3688);
  for(const [op,[count,budget]] of Object.entries(tiers)){
    const xs=r.Offers.filter(o=>o.Op===op);
    assert.equal(xs.length,count*4);
    let late=0,delivered=0;
    const ages=[],statuses={};
    for(const [j,o] of xs.entries()){
      const b=Math.floor(j/count),n=j%count,burst=b%2===1;
      const tick=op==='capture'?(burst?Math.floor(n/4)*100+n%4*2:n*25)
        :op==='recall'?(burst?Math.floor(n/10)*100+n%10*2:n*10)+1
        :op==='audit'?Math.floor(n/3)*250+3:n*500+495;
      assert.equal(o.Offer,(b*6000+tick)*1e6,'retimed offer');
      assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
      assert.ok(Number.isInteger(o.Code)&&o.Code>=100&&o.Code<600);
      const age=o.Done-o.Offer;ages.push(age);
      if(o.Code!==200||age>budget*1e6)late++;
      if(o.Code===200){
        delivered++;
        if(op==='recall'||op==='audit')assert.ok(o.Journal);
      }else statuses[o.Code]=(statuses[o.Code]??0)+1;
      assert.equal(Boolean(o.Probe),profile&&op==='audit','trace contamination or loss');
      if(o.Probe)trace.push(phases(o));
    }
    service[op]={p99NS:percentile(ages,.99),late,delivered,statuses};
  }
  assert.ok(service.capture.delivered===960&&r.LiveJournals>=service.recall.delivered+service.audit.delivered+2);
  const q=r.Background,done=q.LabCompleteAgeNS??[];
  assert.equal(done.length,q.completed_total);
  assert.ok(q.enabled&&q.capacity===8&&done.every(nn));
  const nominations=q.enqueued_total+q.dropped_total+q.deduplicated_total;
  assert.ok(nn(nominations)&&nominations<=service.recall.delivered+service.audit.delivered+1);
  const slowest=trace.slice().sort((a,b)=>b.age-a.age).slice(0,12);
  (waves[seed]??={})[names[k]]={service,cut:r.Checkpoint.Snapshot.runtime_version,
    freshNS:r.FreshNS,worker:{nominations,timely:done.filter(x=>x<=1e9).length},
    trace:profile?{all:summarize(trace),late:summarize(trace.filter(x=>x.age>20e6||x.status!==200)),
      timely:summarize(trace.filter(x=>x.age<=20e6&&x.status===200)),tail:summarize(slowest),slowest}:null};
}
function screen(base,trace){
  const phases=Object.fromEntries(['capture','recall','audit'].map(k=>[k,{
    p99:trace.service[k].p99NS<=1.05*base.service[k].p99NS,
    misses:trace.service[k].late<=base.service[k].late
  }]));
  return {sameCut:base.cut===trace.cut,phases,
    pass:base.cut===trace.cut&&Object.values(phases).every(x=>x.p99&&x.misses)};
}
console.log(JSON.stringify({digest,waves,screens:Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
  observe:screen(w.observe,w.observeTrace),checkpoint:screen(w.checkpoint,w.checkpointTrace)
}]))},null,2));
