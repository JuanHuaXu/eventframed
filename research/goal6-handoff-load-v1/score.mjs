import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??'.', prefix='HANDOFF_LOAD_WAVE ';
const arms=['volatile','durable','lost-seal','missing'];
const phases=['BookNS','ReceiptNS','ApplyNS','AttachNS','SealNS','NoteNS','DeferredNS'];
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const q=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
const ms=n=>n===null?null:Math.round(n/1000)/1000;
const sum=a=>a.reduce((x,y)=>x+y,0);
function route(rows,n){
  assert.equal(rows.length,n);
  for(const x of rows){
    assert(valid(x.Wait)&&valid(x.Call));
    assert.equal(x.Call===0,x.Refused);
    if(x.Refused)assert(x.Wait===0&&!x.Stale);
  }
  const good=rows.filter(x=>!x.Refused&&!x.Stale).map(x=>x.Wait+x.Call);
  return {timely:good.filter(t=>t<=1e8).length,refused:rows.filter(x=>x.Refused).length,
    stale:rows.filter(x=>x.Stale).length,p95:ms(q(good,.95)),raw95:q(good,.95)};
}
const waves=[],deltas=[],affected=[];
for(const build of ['ordinary','race']){
  const path=join(dir,build+'.txt');
  const text=existsSync(path)?readFileSync(path,'utf8'):gunzipSync(readFileSync(path+'.gz')).toString();
  assert.match(text,/\nPASS\n/);
  for(const name of ['Cuts','Integrity','Load'])assert(text.includes('--- PASS: TestLabAuditHandoff'+name+' ('));
  for(const name of ['FIFO','Revocation','ReceiptFirst'])assert(text.includes('--- PASS: TestLabAuditDisposition'+name+' ('));
  const raw=text.split('\n').filter(x=>x.startsWith(prefix)).map(x=>JSON.parse(x.slice(prefix.length)));
  assert.equal(raw.length,16);
  for(const [arm,key] of [['lost-seal','ReceiptNS'],['lost-seal','SealNS'],['missing','DeferredNS'],['durable','AttachNS'],['durable','SealNS']]){
    const samples=raw.filter(w=>w.Arm===arm).flatMap(w=>w.Audit)
      .filter(b=>b[key]>0&&(arm!=='lost-seal'||b.ReceiptReads>0)).map(b=>b[key]);
    affected.push({build,arm,key,n:samples.length,p50:ms(q(samples,.5)),p95:ms(q(samples,.95))});
  }
  for(let round=0;round<4;round++){
    const block=raw.filter(x=>x.Round===round),out={};
    assert.deepEqual(block.map(x=>x.Arm).sort(),[...arms].sort());
    for(const x of block){
      const cap=route(x.Capture.Rows,40),rec=route(x.Recall.Rows,100);
      assert.equal(cap.stale,0);
      assert.equal(x.Audit.length,12);
      const applied=[];
      for(const [i,b] of x.Audit.entries()){
        const good=b.AppliedNS??[];
        assert([0,8].includes(b.Refused));
        assert.equal(b.Refused+b.Expired+good.length,8);
        assert.equal(b.Expired,x.Arm==='missing'&&i%3===0&&!b.Refused?1:0);
        assert.equal(b.Reconciled,x.Arm==='lost-seal'&&i%3===0&&!b.Refused?8:0);
        assert.equal(b.ReceiptReads,b.Reconciled);
        if(b.Refused)assert(phases.every(k=>b[k]===0));
        assert(phases.every(k=>valid(b[k])));
        assert(good.every(valid));
        applied.push(...good);
      }
      assert.equal(x.Applied,applied.length);
      assert.equal(x.Replayed,x.Applied);
      assert(valid(x.UniqueJournals)&&x.UniqueJournals<=100-rec.refused-rec.stale);
      const audit20=applied.filter(n=>n<=20e6).length;
      const p95Group=Object.fromEntries(phases.map(k=>[k,ms(q(x.Audit.filter(b=>!b.Refused).map(b=>b[k]),.95))]));
      out[x.Arm]={build,round,arm:x.Arm,capture:cap,recall:rec,applied:x.Applied,audit20,
        auditP95:ms(q(applied,.95)),expired:sum(x.Audit.map(b=>b.Expired)),auditRefused:sum(x.Audit.map(b=>b.Refused)),
        receiptReads:sum(x.Audit.map(b=>b.ReceiptReads)),p95Group,
        absolute:cap.timely===40&&rec.timely>=99&&audit20===96};
      waves.push(out[x.Arm]);
    }
    for(const name of arms.slice(1)){
      const x=out[name],v=out.volatile;
      const delta=k=>x[k].raw95===null||v[k].raw95===null?null:x[k].raw95-v[k].raw95;
      const cap=delta('capture'),rec=delta('recall');
      deltas.push({build,round,arm:name,capDelta:ms(cap),recDelta:ms(rec),
        joint:x.absolute&&cap!==null&&rec!==null&&cap<=3e6&&rec<=3e6});
    }
  }
}
for(const x of waves){delete x.capture.raw95;delete x.recall.raw95;}
console.log(JSON.stringify({waves,deltas,affected},null,2));
