import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const pct=(a,p)=>a.sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
function read(name){
  const path=join(dir,name+'.txt');
  try{return readFileSync(path,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(path+'.gz')).toString('utf8');}
}
for(const name of ['control','control-race']){
  const raw=read(name);
  for(const test of ['ClonePair','PairedBackupCuts'])assert.match(raw,new RegExp('--- PASS: Test'+test+' '));
  for(const [cut,outcome] of [['backup-corpus','refused'],['backup-copied','refused'],['backup-committed','restored']]){
    assert.ok(raw.includes('PAIR_CUT '+cut+' '+outcome));
  }
}
function parse(name,profiles){
  const raw=read(name);
  assert.match(raw,/--- PASS: TestHandlerAuditTrace \(/);
  assert.doesNotMatch(raw,/DATA RACE/);
  const tag='CLONED_PAIR ';
  const rows=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rows.length,3*profiles.length);
  const result={};
  for(const row of rows){
    const id=row.arrival+'/'+row.seed,mode=row.maintenance;
    assert.ok(profiles.includes(id)&&['none','fenced','clone'].includes(mode)&&row.width===4);
    const group=result[id]??={};
    assert.ok(!(mode in group));
    const b=row.backup;
    assert.equal(b.status,mode==='none'?'not-offered':'sealed');
    const backupNS=b.done-b.began;
    if(mode!=='none'){
      assert.ok(b.began>=805e6&&backupNS>0&&b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
    }
    if(mode==='clone')assert.ok(b.hold_ns>0&&b.hold_ns<=backupNS);
    const stats={backupNS,holdNS:b.hold_ns,restoreNS:b.restore_ns,journalRows:b.journal_rows};
    for(const [key,n,budget] of [['capture',80,1e8],['recall',200,1e8],['audit',24,2e7]]){
      const a=row[key];
      assert.equal(a.length,n);
      for(const x of a)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=a.filter(x=>x.status===200).length;
      if(key!=='audit')assert.equal(success,row.durable[key]);
      stats[key]={offered:n,success,missed:a.filter(x=>x.status!==200||x.done-x.offer>budget).length,
        p99NS:pct(a.map(x=>x.done-x.offer),.99),p95NS:pct(a.map(x=>x.done-x.offer),.95)};
    }
    for(const a of row.audit){
      assert.equal(a.lsn,row.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??row.start_lsn);
    }
    group[mode]=stats;
  }
  for(const k of profiles)assert.equal(Object.keys(result[k]).length,3);
  return result;
}
const ordinary=parse('ordinary',['steady/108127','steady/498331','burst/108127','burst/498331']);
const race=parse('race',['burst/108127']);
const gates=Object.fromEntries(['fenced','clone'].map(mode=>[mode,Object.fromEntries(Object.entries(ordinary).map(([k,g])=>{
  const s=g[mode],base=g.none;
  return [k,{absolute:s.capture.missed+s.recall.missed+s.audit.missed===0,
    captureRelative:s.capture.p99NS<=1.05*base.capture.p99NS,
    recallRelative:s.recall.p99NS<=1.05*base.recall.p99NS}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
