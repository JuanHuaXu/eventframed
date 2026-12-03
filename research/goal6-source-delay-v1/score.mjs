import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??'.',prefix='SOURCE_DELAY_WAVE ';
const arms=['lease12','lease30','lease60'];
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const q=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
const ms=n=>n===null?null:Math.round(n/1000)/1000;
const sum=a=>a.reduce((x,y)=>x+y,0);
const within=a=>a.filter(x=>x<=20e6).length;
function route(x,n){
  assert.equal(x.Rows.length,n);
  for(const r of x.Rows){
    assert(valid(r.Wait)&&valid(r.Call));
    assert.equal(r.Refused,r.Call===0);
    if(r.Refused)assert(r.Wait===0&&!r.Stale);
  }
  const times=x.Rows.filter(r=>!r.Refused&&!r.Stale).map(r=>r.Wait+r.Call);
  return {timely:times.filter(v=>v<=1e8).length,refused:x.Rows.filter(r=>r.Refused).length,
    stale:x.Rows.filter(r=>r.Stale).length,p95:q(times,.95)};
}
const waves=[],matches=[];
for(const build of ['ordinary','race']){
  const path=join(dir,build+'.txt');
  const log=existsSync(path)?readFileSync(path,'utf8'):gunzipSync(readFileSync(path+'.gz')).toString();
  assert.match(log,/\nPASS\n/);
  for(const name of ['SourceWake','SourceDelay','HandoffCuts','HandoffIntegrity',
    'DispositionFIFO','DispositionRevocation','DispositionReceiptFirst']){
    assert(log.includes('--- PASS: TestLabAudit'+name+' ('));
  }
  const raw=log.split('\n').filter(s=>s.startsWith(prefix)).map(s=>JSON.parse(s.slice(prefix.length)));
  assert.equal(raw.length,12);
  for(let r=0;r<4;r++){
    const block=raw.filter(x=>x.Round===r),metrics={};
    assert.deepEqual(block.map(x=>x.Arm).sort(),arms);
    const reference=block[0].Audit.map(b=>b.DelayMS);
    assert.equal(reference.length,12);
    for(const x of block){
      assert.deepEqual(x.Audit.map(b=>b.DelayMS),reference);
      const capture=route(x.Capture,40),recall=route(x.Recall,100);
      assert.equal(capture.stale,0);
      let headTimely=0,headApplied=0,youngerTimely=0,wakes=0;
      const heads=[],young=[];
      for(const b of x.Audit){
        assert(Number.isSafeInteger(b.DelayMS)&&b.DelayMS>=-1);
        assert([0,8].includes(b.Refused));
        assert([0,1].includes(b.Expired));
        assert([0,1].includes(b.Wakes));
        assert(valid(b.DeferredNS));
        const times=b.AppliedNS??[];
        assert(times.every(valid));
        assert.equal(b.Refused+b.Expired+times.length,8);
        assert.equal(b.Reconciled,0);
        const recovered=b.Expired===0&&b.Refused===0;
        if(recovered)assert(b.DelayMS>=3&&times[0]>=b.DelayMS*1e6);
        const early=recovered&&times[0]<=20e6;
        headApplied+=Number(recovered);headTimely+=Number(early);wakes+=b.Wakes;
        const rest=recovered?times.slice(1):times;
        youngerTimely+=within(rest);
        young.push(...rest);
        heads.push({delay:b.DelayMS,admitted:b.Refused===0,recovered,timely:early,
          wait:ms(b.DeferredNS),woke:!!b.Wakes});
      }
      assert.equal(headApplied+young.length,x.Applied);
      assert.equal(x.Applied,x.Replayed);
      assert(valid(x.UniqueJournals)&&x.UniqueJournals<=100-recall.refused-recall.stale);
      metrics[x.Arm]={build,round:r,arm:x.Arm,capture,recall,applied:x.Applied,headApplied,headTimely,
        youngerTimely,youngP95:ms(q(young,.95)),heads,wakes,expired:sum(x.Audit.map(x=>x.Expired)),
        auditRefused:sum(x.Audit.map(x=>x.Refused)),
        absolute:capture.timely===40&&recall.timely>=99&&headTimely+youngerTimely===96};
      waves.push(metrics[x.Arm]);
    }
    for(const k of arms.slice(0,2)){
      const x=metrics[k],ref=metrics.lease60;
      const diff=name=>x[name].p95===null||ref[name].p95===null?null:ms(x[name].p95-ref[name].p95);
      matches.push({build,round:r,arm:k,captureDelta:diff('capture'),recallDelta:diff('recall')});
    }
  }
}
for(const w of waves){w.capture.p95=ms(w.capture.p95);w.recall.p95=ms(w.recall.p95);}
console.log(JSON.stringify({waves,matches},null,2));
