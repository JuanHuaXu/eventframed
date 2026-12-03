import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {partitionWait} from './intervals.mjs';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const prior=process.argv[3]??join(here,'../goal8-receipt-sync-attribution-v1/score.mjs');
const base=JSON.parse(execFileSync(process.execPath,[prior,dir],{encoding:'utf8'}));
const tag='RECEIPT_SYNC ';
const percentile=(a,q)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*q)-1]:null;
const keys=['capture','backup','reader','uncovered'];
function read(name){
  const f=join(dir,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
function parts(j,gen){
  const s=j.sync;
  const total=gen?j.journal_commit_ns:j.insert_end-j.insert_start;
  const flush=s.fsync_ns+s.full_sync_ns;
  const {driver_ns:driver,prepare_ns:prepare,statement_ns:statement,finalize_ns:finalize,step_ns:step}=s;
  for(const v of [driver,prepare,statement,finalize,step])assert.ok(Number.isSafeInteger(v)&&v>0);
  assert.ok(flush<=step&&step<=statement&&prepare+statement+finalize<=driver&&driver<=total);
  const p={prepare,flush,stepOther:step-flush,statementOther:statement-step,
    finalize,driverOther:driver-prepare-statement-finalize,outsideDriver:total-driver};
  assert.equal(Object.values(p).reduce((a,b)=>a+b,0),total);
  return {total,...p};
}
function holder(x,j,kind){
  if(!j.writer){
    assert.ok(!j.gate_end);
    return null;
  }
  assert.ok(x.start<=j.writer&&j.writer<=j.gate_end&&j.gate_end<=j.return&&j.return<=x.done);
  if(j.insert_start)assert.ok(j.writer<=j.insert_start&&j.insert_end<=j.gate_end);
  return {kind,start:j.writer,end:j.gate_end};
}
function fence(r,gen){
  const capture=r.capture.flatMap(x=>(x.trace?.capture??[]).map(j=>({j,h:holder(x,j,'capture')})));
  const holders=capture.flatMap(({h})=>h?[h]:[]);
  const captureTransactions=capture.flatMap(({j,h})=>h&&j.insert_start?
    [{start:j.insert_start,end:j.insert_end}]:[]);
  holders.push(...r.recall.flatMap(x=>(x.trace?.journals??[]).map(j=>holder(x,j,'reader')).filter(Boolean)));
  if(gen)for(const b of r.backups??[]){
    const start=b.fences.outer_start_ns??0;
    const hold=b.fences.outer_hold_ns;
    assert.equal(Boolean(start),hold>0);
    if(b.status==='sealed')assert.ok(hold>0);
    if(hold>0){
      assert.ok(b.began<=start&&start+hold<=b.done);
      holders.push({kind:'backup',start,end:start+hold});
    }
  }
  if(holders.length){
    partitionWait(Math.min(...holders.map(x=>x.start)),Math.max(...holders.map(x=>x.end)),holders);
  }
  const xs=r.recall.filter(x=>x.start>0).map(x=>{
    const bins={capture:0,backup:0,reader:0,uncovered:0};
    let captureTx=0;
    for(const j of x.trace?.journals??[]){
      if(!j.writer)continue;
      assert.ok(j.stripe>0&&j.stripe<=j.writer);
      const p=partitionWait(j.stripe,j.writer,holders);
      for(const k of keys)bins[k]+=p[k];
      for(const tx of captureTransactions){
        captureTx+=Math.max(0,Math.min(tx.end,j.writer)-Math.max(tx.start,j.stripe));
      }
    }
    assert.ok(captureTx<=bins.capture);
    return {latency:x.done-x.offer,queue:x.start-x.enqueue,...bins,captureTx};
  }).sort((a,b)=>b.latency-a.latency);
  const summed=(sample)=>Object.fromEntries([...keys,'captureTx'].map(k=>[k,sample.reduce((n,row)=>n+row[k],0)]));
  const slow=xs.slice(0,6);
  return {held:Object.fromEntries(keys.slice(0,3).map(k=>[k,holders.filter(h=>h.kind===k).length])),
    all:summed(xs),slow:summed(slow),slowRows:slow};
}
function parse(name,pool){
  const result={};
  for(const line of read(name).split('\n').filter(l=>l.startsWith(tag))){
    const r=JSON.parse(line.slice(tag.length)), id=r.arrival+'/'+r.seed, arm=r.maintenance;
    const gen=arm.startsWith('gen-'),g=result[id]??={};
    const commits=r.recall.flatMap(x=>(x.trace?.journals??[]).filter(j=>j.sync).map(j=>parts(j,gen)));
    assert.equal(commits.length,base[name][id][arm].receipts.n);
    if(pool)pool.push(...commits);
    const slow=commits.slice().sort((a,b)=>b.total-a.total).slice(0,6);
    g[arm]={writes:commits.length,over10ms:commits.filter(c=>c.total>1e7).length,
      p95NS:Object.fromEntries(Object.keys(slow[0]).map(k=>[k,percentile(commits.map(c=>c[k]),.95)])),
      slowestExec:slow,fence:fence(r,gen)};
  }
  return result;
}
const pool=[];
const ordinary=parse('ordinary',pool);
const tail=pool.slice().sort((a,b)=>b.total-a.total).slice(0,Math.ceil(pool.length*.01));
const pooledOrdinary={writes:pool.length,over10ms:pool.filter(p=>p.total>1e7).length,
  slowestPercentN:tail.length,maxPreparationFraction:Math.max(...tail.map(p=>p.prepare/p.total))};
console.log(JSON.stringify({gates:base.gates,pooledOrdinary,ordinary,race:parse('race')},null,2));
