import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
const d=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const p=(a,z)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*z)-1]:null;
function read(folder,file,n){
  const path=join(d,folder,file);
  let raw;
  try{raw=readFileSync(path,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(path+'.gz')).toString('utf8');}
  for(const tag of ['TestPhaseIsolation','TestReadyFIFO','TestReadyRetainsActualView','TestHandlerAuditTrace'])assert.ok(raw.includes('--- PASS: '+tag));
  const data=raw.split('\n').filter(x=>x.startsWith('HANDLER_WIDTH ')).map(x=>JSON.parse(x.slice(14)));
  assert.equal(data.length,n);
  const by={};
  for(const r of data){
    assert.ok(['steady','burst'].includes(r.arrival)&&[71237,329147].includes(r.seed)&&[4,8,12].includes(r.width));
    const group=by[[r.arrival,r.seed].join('/')]??={};
    assert.ok(!(r.width in group));
    const stats={};
    for(const [k,count,limit] of [['capture',40,1e8],['recall',100,1e8],['audit',12,2e7]]){
      const rows=r[k];assert.equal(rows.length,count);
      const success=rows.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      const queue=[],execution=[],stripe=[],writer=[],insert=[],attempts=[];
      let lateQueueDominant=0,lateQueueOverDeadline=0,lateTraceCount=0;
      for(const x of rows){
        assert.ok(x.enqueue>=x.offer&&x.done>=x.enqueue);
        if(x.start===0){assert.equal(x.status,429);continue;}
        assert.ok(x.start>=x.enqueue&&x.done>=x.start);
        queue.push(x.start-x.enqueue);execution.push(x.done-x.start);
        if(k==='audit')continue;
        const spans=(k==='recall'?x.trace.journals:x.trace.capture)??[];
        if(x.status===200)assert.ok(spans.length>0);
        let st=0,wr=0,ins=0,last=x.start;
        for(const t of spans){
          assert.ok(t.enter>=last&&t.return>=t.enter&&t.return<=x.done);
          last=t.return;
          if(k==='recall'){
            if(t.encoded)assert.ok(t.enter<=t.encoded&&t.encoded<=t.stripe&&t.stripe<=t.writer&&t.writer<=t.return);
            st+=t.encoded?t.stripe-t.encoded:0;
            wr+=t.stripe?t.writer-t.stripe:0;
          }else{
            assert.ok(t.enter<=t.writer&&t.writer<=t.event&&t.event<=t.return);
            wr+=t.writer-t.enter;
          }
          if(t.insert_start){
            assert.ok(t.insert_start>=t.writer&&t.insert_start<=t.insert_end&&t.insert_end<=t.return);
            ins+=t.insert_end-t.insert_start;
          }
        }
        stripe.push(st);writer.push(wr);insert.push(ins);attempts.push(spans.length);
        if(k==='recall'&&x.status===200&&x.done-x.offer>limit){
          lateTraceCount++;
          lateQueueDominant+=Number(x.start-x.enqueue>x.done-x.start);
          lateQueueOverDeadline+=Number(x.start-x.offer>limit);
          assert.ok(st+wr+ins<=x.done-x.start);
        }
      }
      stats[k]={offered:count,success,refused:count-queue.length,missed:rows.filter(x=>x.status!==200||x.done-x.offer>limit).length,
        endP99:p(rows.map(x=>x.done-x.offer),.99),queueP95:p(queue,.95),queueP99:p(queue,.99),
        executionP95:p(execution,.95),stripeP95:p(stripe,.95),writerP95:p(writer,.95),insertP95:p(insert,.95),
        maxAttempts:attempts.length?Math.max(...attempts):null,lateTraceCount,lateQueueDominant,lateQueueOverDeadline};
    }
    let last=r.start_lsn;
    const ok=r.capture.filter(x=>x.status===200);
    for(const x of ok){assert.ok(x.lsn>last&&x.published>=x.done);last=x.lsn;}
    for(const x of r.audit){
      assert.equal(x.lsn,ok.filter(c=>c.published<=x.enqueue).at(-1)?.lsn??r.start_lsn);
      if(x.status===200)assert.equal(x.spans.length,2);
    }
    group[r.width]=stats;
  }
  for(const g of Object.values(by))assert.equal(Object.keys(g).length,3);
  return by;
}
function pass(folder){
  const ordinary=read(folder,'ordinary.txt',12),race=read(folder,'race.txt',3);
  assert.equal(Object.keys(ordinary).length,4);assert.deepEqual(Object.keys(race),['burst/71237']);
  const gates=Object.fromEntries([8,12].map(w=>[w,Object.entries(ordinary).every(([k,b])=>{
    const a=b[w],base=b[4];
    return a.capture.missed+a.recall.missed+a.audit.missed===0&&a.capture.endP99<=1.05*base.capture.endP99
      &&(!k.startsWith('burst/')||a.recall.endP99<base.recall.endP99);
  })]));
  return {ordinary,race,gates};
}
console.log(JSON.stringify({screen:pass('screen'),repeat:pass('repeat')},null,2));
