import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??'.',prefix='READY_APPLY_WAVE ';
const schedules=['phase0','phase5','phase13','spread1'];
function log(name){
  const path=join(dir,name+'.txt');
  return existsSync(path)?readFileSync(path,'utf8'):gunzipSync(readFileSync(path+'.gz')).toString();
}
const cutLog=log('batch-tests');
assert.match(cutLog,/\nPASS\n/);
const cuts=[];
for(const width of [1,8])for(const phase of ['staged','committed','acked']){
  const name=`TestLabReadyProcessCuts/${width}/${phase}`;
  assert(cutLog.includes('--- PASS: '+name+' ('),name);
  cuts.push({width,phase,passed:true});
}
const q=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
const ms=n=>n===null?null:Math.round(n/1000)/1000;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const sum=a=>a.reduce((s,x)=>s+x,0);
const timely=(a,n)=>a.filter(v=>v<=n*1e6).length;
const delta=(a,b)=>a===null||b===null?null:a-b;
function route(x,n){
  assert.equal(x.Rows.length,n);
  for(const r of x.Rows){
    assert(valid(r.Wait)&&valid(r.Call));
    assert.equal(r.Call===0,r.Refused);
    if(r.Refused)assert(!r.Stale&&r.Wait===0);
  }
  const ok=x.Rows.filter(r=>!r.Refused&&!r.Stale);
  const total=ok.map(r=>r.Wait+r.Call);
  return {timely:timely(total,100),refused:x.Rows.filter(r=>r.Refused).length,stale:x.Rows.filter(r=>r.Stale).length,p95:q(total,.95)};
}

const waves=[], contrasts=[];
for(const build of ['ordinary','race']){
  const text=log(build);
  assert.match(text,/\nPASS\n/);
  const raw=text.split('\n').filter(s=>s.startsWith(prefix)).map(s=>JSON.parse(s.slice(prefix.length)));
  assert.equal(raw.length,8);
  for(let round=0;round<4;round++){
    const rows=raw.filter(r=>r.Round===round),out={};
    assert.deepEqual(rows.map(r=>r.Arm).sort(),['ready8','serial']);
    for(const x of rows){
      assert.equal(x.Schedule,schedules[round]);
      const cap=route(x.Capture,40),rec=route(x.Recall,100);
      const a=x.Audit,n=96-a.Refused;
      assert.equal(a.Offered,96);assert(valid(a.Refused)&&a.Refused<=96);
      assert.equal(x.Applied,n);assert.equal(x.Replayed,n);
      assert(valid(x.UniqueJournals)&&x.UniqueJournals<=100-rec.refused-rec.stale);
      for(const v of [a.BookedNS,a.TerminalNS,a.CompletedNS,a.ProcessNS]){
        assert.equal(v.length,n);assert(v.every(valid));
      }
      for(let i=0;i<n;i++)assert(a.BookedNS[i]<=a.TerminalNS[i]&&a.TerminalNS[i]<=a.CompletedNS[i]);
      const sizes=a.GroupSizes,locks=x.BatchTimes;
      const width=x.Arm==='serial'?1:Number(x.Arm.at(-1));
      assert.equal(sum(sizes),n);
      assert(sizes.every(v=>valid(v)&&v>0&&v<=width));
      assert.equal(locks.length,sizes.length);
      assert(locks.every(v=>valid(v.WaitNS)&&valid(v.HoldNS)&&v.HoldNS>0));
      const count20=timely(a.TerminalNS,20);
      out[x.Arm]={build,round,schedule:x.Schedule,arm:x.Arm,capture:cap,recall:rec,applied:n,auditRefused:a.Refused,
        audit20:count20,audit100:timely(a.TerminalNS,100),auditP95:ms(q(a.TerminalNS,.95)),
        groups:sizes.length,meanGroup:n/sizes.length,maxGroup:Math.max(...sizes),
        writerWaitP95:ms(q(locks.map(x=>x.WaitNS),.95)),writerHoldP95:ms(q(locks.map(x=>x.HoldNS),.95)),
        absolute:cap.timely===40&&rec.timely>=99&&count20===96};
      waves.push(out[x.Arm]);
    }
    for(const name of ['ready8']){
      const r=out[name],s=out.serial;
      const c=delta(r.capture.p95,s.capture.p95),q=delta(r.recall.p95,s.recall.p95);
      contrasts.push({build,round,schedule:r.schedule,arm:name,captureDelta:ms(c),recallDelta:ms(q),
        joint:r.absolute&&c!==null&&q!==null&&c<=3e6&&q<=3e6});
    }
    for(const x of Object.values(out)){
      x.capture.p95=ms(x.capture.p95);x.recall.p95=ms(x.recall.p95);
    }
  }
}
console.log(JSON.stringify({cuts,waves,contrasts},null,2));
