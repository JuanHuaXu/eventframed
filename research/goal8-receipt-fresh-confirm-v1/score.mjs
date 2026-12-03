import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','timer','gen-final','gen-initial'];
const offers=[805,1205,2405,2805,4005,4405].map(n=>n*1e6);
const pct=(a,q)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(q*a.length)-1]:null;
function read(k){
  const f=join(dir,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const k of ['control','control-race']){
  const s=read(k);
  assert.doesNotMatch(s,/DATA RACE/);
  for(const t of ['TestInitialHandoffWaitDoesNotHoldCorpus','TestGenerationNativePair','TestInitialAuthorityProcessCuts',
    'TestFinalPublicationCuts','TestProofRetainsOfferBoundary','TestVerifiedImportBounds']){
    assert.ok(s.includes('--- PASS: '+t+' ('));
  }
}
const keys=['handlerQueue','stripeWait','corpusWait','handoff','journalQueue','writeSpan','commit','witness'];
function receipt(x,gen){
  const s=Object.fromEntries(keys.map(k=>[k,0]));
  s.handlerQueue=x.start-x.enqueue;
  const t=x.trace??{},journals=t.journals??[],waits=t.waits??[];
  assert.equal(waits.length,journals.filter(j=>j.paused).length);
  let previous=x.start;
  for(const j of journals){
    assert.ok(j.enter>=previous&&j.return>=j.enter&&j.return<=x.done);
    previous=j.return;
    if(j.writer){
      assert.ok(j.enter<=j.encoded&&j.encoded<=j.stripe&&j.stripe<=j.writer&&j.writer<=j.return);
      s.stripeWait+=j.stripe-j.encoded;
      s.corpusWait+=j.writer-j.stripe;
    }
    if(j.insert_start){
      assert.ok(j.writer<=j.insert_start&&j.insert_start<=j.insert_end&&j.insert_end<=j.return);
      const w=j.insert_end-j.insert_start;
      const q=j.journal_queue_ns??0,c=j.journal_commit_ns??0,h=j.witness_ns??0;
      assert.ok(q+c+h<=w);
      assert.ok(q>=0&&c>=0&&h>=0);
      if(!gen)assert.equal(q+c+h,0);
      if(j.paused)assert.equal(c+h,0);
      s.journalQueue+=q;s.writeSpan+=w;s.commit+=c;s.witness+=h;
    }
  }
  for(const [i,w] of waits.entries()){
    const j=journals.filter(j=>j.paused)[i];
    assert.ok(j.return<=w.start&&w.start<=w.end&&w.end<=x.done);
    assert.ok(journals.every(q=>q.enter>=w.end||q.return<=w.start));
    s.handoff+=w.end-w.start;
  }
  return {s,latency:x.done-x.offer};
}
function summarizeReceipts(xs,gen){
  const measured=xs.filter(x=>x.start>0).map(x=>receipt(x,gen));
  const tail=measured.slice().sort((a,b)=>b.latency-a.latency).slice(0,6);
  return {traceCount:measured.length,tailCount:tail.length,
    phases:Object.fromEntries(keys.map(k=>{
      const active=measured.map(x=>x.s[k]).filter(x=>x>0);
      return [k,{n:active.length,p95NS:pct(measured.map(x=>x.s[k]),.95),activeP95NS:pct(active,.95),
        tailMedianNS:pct(tail.map(x=>x.s[k]),.5),tailMaxNS:Math.max(...tail.map(x=>x.s[k]))}];
    }))};
}
function parse(k,profiles){
  const raw=read(k),tag='RECEIPT_FRESH ',groups={};
  assert.match(raw,/--- PASS: TestHandlerAuditTrace \(/);
  assert.doesNotMatch(raw,/DATA RACE/);
  const rs=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rs.length,4*profiles.length);
  for(const r of rs){
    const id=r.arrival+'/'+r.seed,m=r.maintenance;
    assert.ok(profiles.includes(id)&&modes.includes(m)&&r.width===4);
    const g=groups[id]??={};
    assert.ok(!(m in g));
    const s=g[m]={rotations:r.rotations??[]};
    const gen=m.startsWith('gen-');
    assert.equal(s.rotations.length,gen?3:0);
    if(m==='none')assert.equal(r.backups,null);
    else{
      assert.deepEqual(r.backups.map(b=>b.offer),offers);
      s.backups=r.backups.map(b=>{
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status==='sealed'){
          assert.ok(b.staged>=b.began&&b.seal>=b.offer+65e6&&b.done>=b.seal&&b.hold_ns>0);
          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
        }else assert.ok(['busy','expired','oversize'].includes(b.status)&&b.clean);
        return {status:b.status,completionNS:b.done-b.offer,onTime:b.status==='sealed'&&b.done-b.offer<=1500e6};
      });
    }
    for(const [k,n,d] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const xs=r[k];
      assert.equal(xs.length,n);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      s[k]={success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>d).length,p99NS:pct(xs.map(x=>x.done-x.offer),.99)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
    s.receipt=summarizeReceipts(r.recall,gen);
    if(m!=='gen-initial')assert.equal(s.receipt.phases.handoff.n,0);
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,4);
  return groups;
}
const ordinary=parse('ordinary',['steady/807317','steady/964657','burst/807317','burst/964657']);
const race=parse('race',['burst/807317']);
const gates=Object.fromEntries(Object.entries(ordinary).map(([k,g])=>[k,Object.fromEntries(modes.slice(1).map(m=>{
  const s=g[m],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const relative=s.capture.p99NS<=1.05*base.capture.p99NS&&s.recall.p99NS<=1.05*base.recall.p99NS;
  const onTime=s.backups.filter(b=>b.onTime).length;
  return [m,{absolute,relative,onTime,joint:absolute&&relative&&onTime===6}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
