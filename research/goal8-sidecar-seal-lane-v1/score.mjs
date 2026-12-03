import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','immediate','timer','quiet'];
const pct=(a,p)=>a.sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
function read(label){
  const f=join(dir,label+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const name of ['control','control-race']){
  const raw=read(name);
  for(const test of ['ClonePair','PairedBackupCuts'])assert.match(raw,new RegExp('--- PASS: Test'+test+' '));
  for(const c of ['backup-corpus','backup-staged','backup-copied'])assert.ok(raw.includes('PAIR_CUT '+c+' refused'));
  assert.ok(raw.includes('PAIR_CUT backup-committed restored'));
}
function parse(label,profiles){
  const raw=read(label), groups={};
  assert.match(raw,/--- PASS: TestHandlerAuditTrace \(/);
  assert.match(raw,/--- PASS: TestSealLaneCapacityAndQuiet \(/);
  assert.doesNotMatch(raw,/DATA RACE/);
  const tag='SEAL_LANE ';
  const rows=raw.split('\n').filter(s=>s.startsWith(tag)).map(s=>JSON.parse(s.slice(tag.length)));
  assert.equal(rows.length,modes.length*profiles.length);
  for(const r of rows){
    const profile=r.arrival+'/'+r.seed, mode=r.maintenance, b=r.backup;
    assert.ok(profiles.includes(profile)&&modes.includes(mode)&&r.width===4);
    const g=groups[profile]??={};
    assert.ok(!(mode in g));
    const s={};
    if(mode==='none')assert.equal(b.status,'not-offered');
    else{
      assert.ok(['sealed','expired'].includes(b.status)&&b.began>=805e6&&b.staged>=b.began&&b.done>=b.staged&&b.hold_ns>0);
      if(b.status==='sealed'){
        assert.ok(b.seal>=b.staged&&b.done>=b.seal&&b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
        if(mode==='timer')assert.ok(b.seal>=870e6);
      }else assert.equal(b.seal,0);
      s.backup={status:b.status,holdNS:b.hold_ns,waitNS:b.seal?b.seal-b.staged:null,
        sealNS:b.seal?b.done-b.seal:null,completionNS:b.done-805e6,
        onTime:b.status==='sealed'&&b.done-805e6<=1500e6,sealPending:b.seal_pending,
        foregroundOffersWhileSealing:b.seal?[...r.capture,...r.recall].filter(x=>x.offer>=b.seal&&x.offer<=b.done).length:null,
        sealIdleNS:b.seal_idle_ns,restoreNS:b.restore_ns,journalRows:b.journal_rows};
    }
    for(const [key,n,budget] of [['capture',80,1e8],['recall',200,1e8],['audit',24,2e7]]){
      const a=r[key];
      assert.equal(a.length,n);
      for(const x of a)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=a.filter(x=>x.status===200).length;
      if(key!=='audit')assert.equal(success,r.durable[key]);
      s[key]={offered:n,success,missed:a.filter(x=>x.status!==200||x.done-x.offer>budget).length,
        p99NS:pct(a.map(x=>x.done-x.offer),.99),p95NS:pct(a.map(x=>x.done-x.offer),.95)};
    }
    for(const a of r.audit){
      assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
    }
    g[mode]=s;
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,modes.length);
  return groups;
}
const ordinary=parse('ordinary',['steady/415091','steady/710933','burst/415091','burst/710933']);
const race=parse('race',['burst/415091']);
const gates=Object.fromEntries(modes.slice(1).map(mode=>[mode,Object.fromEntries(Object.entries(ordinary).map(([k,v])=>{
  const s=v[mode],base=v.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const captureRelative=s.capture.p99NS<=1.05*base.capture.p99NS;
  const recallRelative=s.recall.p99NS<=1.05*base.recall.p99NS;
  return [k,{absolute,captureRelative,recallRelative,backupOnTime:s.backup.onTime,
    joint:absolute&&captureRelative&&recallRelative&&s.backup.onTime}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
