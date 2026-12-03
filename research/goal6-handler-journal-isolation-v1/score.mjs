import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['native','delete','wal'];
const pct=(xs,p)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1]:null;
function log(folder,name){
  const p=join(dir,folder,name);
  try{return readFileSync(p,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(p+'.gz')).toString('utf8');}
}
function read(folder,file,count){
  const raw=log(folder,file);
  for(const tag of ['TestSidecarAfterAckDeath','TestFrozenJournalParity','TestHandlerAuditTrace'])assert.ok(raw.includes('--- PASS: '+tag));
  for(const mode of ['delete','wal'])assert.ok(raw.includes('CUT_AFTER_ACK '+mode));
  const frozen=raw.match(/^FROZEN_SIDECAR (\d+) ([0-9a-f]{64})$/m);
  assert.ok(frozen);assert.equal(Number(frozen[1]),32);
  const data=raw.split('\n').filter(x=>x.startsWith('SIDECAR_RECALL ')).map(x=>JSON.parse(x.slice(15)));
  assert.equal(data.length,count);
  const profiles={};
  for(const r of data){
    assert.ok(['steady','burst'].includes(r.arrival)&&[26839,519167].includes(r.seed)&&r.width===4&&modes.includes(r.journal));
    const group=profiles[r.arrival+'/'+r.seed]??={};
    assert.ok(!(r.journal in group));
    const stats={};
    for(const [k,n,deadline] of [['capture',40,1e8],['recall',100,1e8],['audit',12,2e7]]){
      const xs=r[k];assert.equal(xs.length,n);
      const success=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      const queue=[],work=[],writer=[],stripe=[],insert=[];
      let committed=0;
      for(const x of xs){
        assert.ok(x.enqueue>=x.offer&&x.done>=x.enqueue);
        if(x.start===0){assert.equal(x.status,429);continue;}
        assert.ok(x.start>=x.enqueue&&x.done>=x.start);
        queue.push(x.start-x.enqueue);work.push(x.done-x.start);
        if(k==='audit')continue;
        const spans=(k==='recall'?x.trace.journals:x.trace.capture)??[];
        if(x.status===200)assert.ok(spans.length);
        let wa=0,st=0,ins=0,end=x.start;
        for(const t of spans){
          assert.ok(t.enter>=end&&t.return>=t.enter&&t.return<=x.done);
          end=t.return;
          if(k==='recall'){
            if(t.encoded)assert.ok(t.enter<=t.encoded&&t.encoded<=t.stripe&&t.stripe<=t.writer&&t.writer<=t.return);
            wa+=t.writer-t.stripe||0;st+=t.stripe-t.encoded||0;
          }else{
            assert.ok(t.enter<=t.writer&&t.writer<=t.event&&t.event<=t.return);
            wa+=t.writer-t.enter;
          }
          if(t.insert_start){
            assert.ok(t.writer<=t.insert_start&&t.insert_start<=t.insert_end&&t.insert_end<=t.return);
            ins+=t.insert_end-t.insert_start;committed++;
          }
        }
        writer.push(wa);stripe.push(st);insert.push(ins);
      }
      stats[k]={offered:n,success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>deadline).length,
        refused:xs.filter(x=>x.start===0).length,p99:pct(xs.map(x=>x.done-x.offer),.99),
        queueP95:pct(queue,.95),workP95:pct(work,.95),writerWaitP95:pct(writer,.95),
        stripeWaitP95:pct(stripe,.95),insertP95:pct(insert,.95),insertSpans:committed};
    }
    const ok=r.capture.filter(x=>x.status===200);
    for(const a of r.audit){
      assert.equal(a.lsn,ok.filter(x=>x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
      if(a.status===200)assert.equal(a.spans.length,2);
    }
    group[r.journal]=stats;
  }
  for(const g of Object.values(profiles))assert.equal(Object.keys(g).length,3);
  return {frozen:frozen[2],profiles};
}
function summary(folder){
  assert.match(log(folder,'binding.txt'),/--- PASS: TestLabSplitJournalBoundReceipt/);
  const ordinary=read(folder,'ordinary.txt',12),race=read(folder,'race.txt',3);
  assert.equal(Object.keys(ordinary.profiles).length,4);
  assert.deepEqual(Object.keys(race.profiles),['burst/26839']);
  const gates=Object.fromEntries(modes.slice(1).map(m=>[
    m,Object.entries(ordinary.profiles).every(([k,v])=>{
      const a=v[m],b=v.native;
      return a.capture.missed+a.recall.missed+a.audit.missed===0&&a.capture.p99<=1.05*b.capture.p99
        &&(!k.startsWith('burst/')||a.recall.p99<b.recall.p99);
    }),
  ]));
  return {ordinary,race,gates};
}
if(process.argv[3]==='single')console.log(JSON.stringify(summary('.'),null,2));
else console.log(JSON.stringify({screen:summary('screen'),repeat:summary('repeat')},null,2));
