import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const arms=['none','timer','gen-only','gen-initial'];
const Ns=1e6;
const offers=[805,1205,2405,2805,4005,4405].map(n=>n*Ns);
const pct=(xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(q*xs.length)-1]:null;
function read(name){
  const f=join(dir,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const name of ['control','control-race']){
  const log=read(name);
  assert.doesNotMatch(log,/DATA RACE/);
  for(const test of ['TestInitialHandoffWaitDoesNotHoldCorpus','TestGenerationNativePair',
    'TestInitialAuthorityProcessCuts','TestFinalPublicationCuts','TestProofRetainsOfferBoundary','TestVerifiedImportBounds']){
    assert.ok(log.includes('--- PASS: '+test+' ('),test);
  }
}
function receipts(xs,gen){
  const rows=[];
  const requests=[];
  for(const x of xs.filter(x=>x.start>0)){
    const {journals=[],waits=[]}=x.trace??{};
    const paused=journals.filter(j=>j.paused);
    assert.equal(waits.length,paused.length);
    for(const [i,w] of waits.entries()){
      assert.ok(paused[i].return<=w.start&&w.start<=w.end&&w.end<=x.done);
      assert.ok(journals.every(j=>j.enter>=w.end||j.return<=w.start));
    }
    const req={latencyNS:x.done-x.offer,queueNS:x.start-x.enqueue,corpusNS:0,
      waitNS:waits.reduce((n,w)=>n+w.end-w.start,0),execNS:0,syncNS:0};
    requests.push(req);
    let prev=x.start;
    for(const j of journals){
      assert.ok(prev<=j.enter&&j.enter<=j.return&&j.return<=x.done);
      prev=j.return;
      if(j.writer){
        assert.ok(j.enter<=j.encoded&&j.encoded<=j.stripe&&j.stripe<=j.writer&&j.writer<=j.return);
        req.corpusNS+=j.writer-j.stripe;
      }
      if(!j.insert_start){
        assert.equal(j.sync,undefined);
        continue;
      }
      assert.ok(j.writer<=j.insert_start&&j.insert_start<=j.insert_end&&j.insert_end<=j.return);
      const span=j.insert_end-j.insert_start;
      const lock=j.journal_queue_ns??0, commit=j.journal_commit_ns??0, witness=j.witness_ns??0;
      assert.ok(lock>=0&&commit>=0&&witness>=0&&lock+commit+witness<=span);
      if(j.paused||gen&&!commit){
        assert.equal(j.sync,undefined);
        continue;
      }
      const execNS=gen?commit:span;
      if(!gen)assert.equal(lock+commit+witness,0);
      const {fsync_calls:fs,full_sync_calls:full,fsync_ns:fsNS,full_sync_ns:fullNS}=j.sync;
      for(const v of [fs,full,fsNS,fullNS])assert.ok(Number.isSafeInteger(v)&&v>=0);
      const syncNS=fsNS+fullNS;
      assert.ok(fs+full>0&&syncNS<=execNS);
      const row={execNS,syncNS,remainderNS:execNS-syncNS,fs,full};
      rows.push(row);
      req.execNS+=execNS;
      req.syncNS+=syncNS;
    }
  }
  assert.ok(rows.length>0);
  const sum=(k)=>rows.reduce((n,r)=>n+r[k],0);
  const spikes=rows.filter(r=>r.execNS>10*Ns);
  return {n:rows.length, requests:requests.length, handoff:requests.filter(r=>r.waitNS>0).length,
    fsyncCalls:sum('fs'),fullSyncCalls:sum('full'),
    p95NS:Object.fromEntries(['execNS','syncNS','remainderNS'].map(k=>[k,pct(rows.map(r=>r[k]),.95)])),
    p99NS:Object.fromEntries(['execNS','syncNS','remainderNS'].map(k=>[k,pct(rows.map(r=>r[k]),.99)])),
    spikes:spikes.map(r=>({...r,syncFraction:r.syncNS/r.execNS})).sort((a,b)=>b.execNS-a.execNS),
    slowestExec:rows.sort((a,b)=>b.execNS-a.execNS).slice(0,6),
    slowestRequests:requests.sort((a,b)=>b.latencyNS-a.latencyNS).slice(0,6)};
}
function parse(name,profiles){
  const log=read(name),tag='RECEIPT_SYNC ';
  assert.match(log,/--- PASS: TestHandlerAuditTrace \(/);
  assert.doesNotMatch(log,/DATA RACE/);
  const rows=log.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  assert.equal(rows.length,arms.length*profiles.length);
  const groups={};
  for(const r of rows){
    const id=r.arrival+'/'+r.seed,arm=r.maintenance;
    assert.ok(profiles.includes(id)&&arms.includes(arm)&&r.width===4);
    const group=groups[id]??={};
    assert.ok(!group[arm]);
    const s=group[arm]={};
    const gen=arm.startsWith('gen-');
    assert.equal((r.rotations??[]).length,gen?3:0);
    if(arm==='none'||arm==='gen-only'){
      assert.equal(r.backups,null);
      s.timelyRestores=null;
    }else{
      assert.deepEqual(r.backups.map(b=>b.offer),offers);
      s.timelyRestores=0;
      for(const b of r.backups){
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status==='sealed'){
          assert.ok(b.staged>=b.began&&b.seal>=b.offer+65*Ns&&b.done>=b.seal&&b.hold_ns>0);
          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
          s.timelyRestores+=Number(b.done-b.offer<=1500*Ns);
        }else assert.ok(['busy','expired','oversize'].includes(b.status)&&b.clean);
      }
    }
    for(const [k,n,d] of [['capture',240,100],['recall',600,100],['audit',72,20]]){
      const xs=r[k];
      assert.equal(xs.length,n);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      s[k]={success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>d*Ns).length,
        p99NS:pct(xs.map(x=>x.done-x.offer),.99)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
    s.receipts=receipts(r.recall,gen);
    if(!gen)assert.equal(s.receipts.handoff,0);
  }
  for(const group of Object.values(groups))assert.equal(Object.keys(group).length,arms.length);
  return groups;
}
const ordinary=parse('ordinary',['steady/256019','steady/852089','burst/256019','burst/852089']);
const race=parse('race',['burst/256019']);
const gates=Object.fromEntries(Object.entries(ordinary).map(([id,g])=>[id,Object.fromEntries(arms.map(arm=>{
  const s=g[arm],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const relative=s.capture.p99NS<=1.05*base.capture.p99NS&&s.recall.p99NS<=1.05*base.recall.p99NS;
  return [arm,{absolute,relative,joint:s.timelyRestores===null?null:absolute&&relative&&s.timelyRestores===6}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
