import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const tag='DAEMON_WAVE ';
const names=['off','trace','fast','fast-trace'];
const counts={capture:240,recall:600,audit:72,rotate:10};
const budgets={capture:1e8,recall:1e8,audit:2e7,rotate:1e8};
const seeds=[208593690,1469792172];
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const pct=(xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(q*xs.length)-1]:null;
const ns=n=>Number.isSafeInteger(n)&&n>=0;
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString('utf8');}
assert.match(raw,/--- PASS: TestResearchDaemonContract \(/);
const rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const waves={};
function expected(op,i){
 const b=Math.floor(i/counts[op]),j=i%counts[op],burst=b%2===1;
 const ms=op==='audit'?Math.floor(j/3)*250+3
  :op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
  :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
  :j*500+495;
 return (b*6000+ms)*1e6;
}
function worker(q){
 const dispatch=q.LabDispatchAgeNS??[],complete=q.LabCompleteAgeNS??[];
 assert.ok(q.enabled&&q.LabBusyTicks<=q.LabTicks);
 assert.equal(complete.length,q.completed_total);
 assert.ok(dispatch.length>=q.completed_total+q.stale_total+q.failed_total);
 assert.ok(dispatch.length<=q.LabTicks-q.LabBusyTicks);
 assert.ok([...dispatch,...complete].every(ns));
 return {ticks:q.LabTicks,busy:q.LabBusyTicks,queued:q.enqueued_total,dropped:q.dropped_total,
  stale:q.stale_total,complete:q.completed_total,failed:q.failed_total,depth:q.queue_depth,dispatch:dispatch.length,
  dispatchAgeP95:pct(dispatch,.95),completeAgeP95:pct(complete,.95)};
}
function observe(o){
 const p=o.Probe.Server;
 const s=[p.Search,p.Model,p.Rank,p.Receipt,p.Pack];
 const sOther=p.Service-sum(s),httpOther=p.HTTP-p.Decode-p.Service-p.Encode;
 const d={dispatch:o.Start-o.Offer,clientOutside:o.ClientNS-p.HTTP,
  responseCheck:o.Done-o.Start-o.ClientNS,decode:p.Decode,search:p.Search,model:p.Model,
  rank:p.Rank,receipt:p.Receipt,pack:p.Pack,serviceOther:sOther,encode:p.Encode,httpOther};
 assert.ok(Object.values(d).every(ns),'overlapping Recall trace phases');
 assert.equal(sum(Object.values(d)),o.Done-o.Offer);
 let fence=0,stripe=0,queue=0,commit=0,sync=0;
 for(const j of o.Probe.Journals){
  if(j.writer>0){
   assert.ok(j.enter<=j.encoded&&j.encoded<=j.stripe&&j.stripe<=j.writer&&j.writer<=j.return);
   stripe+=j.stripe-j.encoded;
   fence+=j.writer-j.stripe;
  }
  queue+=j.journal_queue_ns??0;
  commit+=j.journal_commit_ns??0;
  sync+=(j.sync?.fsync_ns??0)+(j.sync?.full_sync_ns??0);
 }
 assert.ok(sync<=commit&&fence+stripe+queue+commit<=p.Receipt,'nested receipt spans exceed receipt interval');
 return {...d,fence,stripe,journalQueue:queue,commit,sync,attempts:p.Attempts};
}
for(const [i,r] of rows.entries()){
 const seed=seeds[Math.floor(i/4)],arm=names[i<4?i:7-i];
 assert.equal(r.Seed,seed);
 assert.equal(r.Policy,arm);
 assert.equal(r.Profile,arm.includes('trace'));
 assert.equal(r.CadenceMS,arm.startsWith('fast')?50:30000);
 const during=worker(r.Background),idle=r.AfterIdle.enabled?worker(r.AfterIdle):null;
 if(r.CadenceMS===50){
  assert.ok(during.ticks>0&&idle&&idle.ticks>=during.ticks);
  assert.ok(idle.dispatch>=during.dispatch&&idle.stale>=during.stale&&idle.complete>=during.complete);
 }else assert.equal(idle,null);
 const result={cadence:r.CadenceMS,profile:r.Profile,worker:during,afterIdle:idle,replayed:r.Replayed,journals:r.LiveJournals};
 assert.ok(r.Offers.length===sum(Object.values(counts))*4&&r.Offers.every(o=>o.Error===''));
 const nsRead=[];
 for(const [op,n] of Object.entries(counts)){
  const xs=r.Offers.filter(o=>o.Op===op);
  assert.equal(xs.length,4*n);
  for(const [j,o] of xs.entries()){
   assert.equal(o.Offer,expected(op,j),'offer schedule changed');
   assert.ok(ns(o.Start-o.Offer)&&ns(o.Done-o.Start));
   if((op==='recall'||op==='audit')&&o.Code===200){
    assert.ok(o.Journal&&ns(o.ClientNS)&&o.FirstByteNS>0&&o.FirstByteNS<=o.ClientNS);
    assert.equal(o.Probe!==null,r.Profile,'missing or unexpected Recall trace');
    if(r.Profile){
     const d=observe(o);
     if(op==='recall')nsRead.push({elapsed:o.Done-o.Offer,d});
    }
   }
  }
  result[op]={ok:xs.filter(o=>o.Code===200).length,missed:xs.filter(o=>o.Code!==200||o.Done-o.Offer>budgets[op]).length,
   p99NS:pct(xs.map(o=>o.Done-o.Offer),.99)};
 }
 assert.equal(result.capture.ok,r.Replayed);
 if(r.Profile&&nsRead.length){
  nsRead.sort((a,b)=>b.elapsed-a.elapsed);
  const median=xs=>Object.fromEntries(Object.keys(xs[0].d).map(k=>[k,pct(xs.map(x=>x.d[k]),.5)]));
  result.trace={n:nsRead.length,p50:median(nsRead),slowest24P50:median(nsRead.slice(0,24))};
 }
 (waves[seed]??={})[arm]=result;
}
const perturbation=Object.fromEntries(Object.entries(waves).map(([seed,m])=>[seed,Object.fromEntries(
 [['off','trace'],['fast','fast-trace']].map(([c,t])=>[t,['capture','recall','audit'].every(k=>
  m[t][k].p99NS<=1.05*m[c][k].p99NS&&m[t][k].missed<=m[c][k].missed)]))]));
console.log(JSON.stringify({waves,perturbation},null,2));
