import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','timer','buffered','nocache'];
const offers=[805,1205,2405,2805,4005,4405].map(x=>x*1e6);
const phaseNames=['clone','sync-corpus','sync-sidecar','hash-corpus','hash-sidecar','manifest'];
const pct=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
function read(name){
  const f=join(dir,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const f of ['control','control-race']){
  const raw=read(f);
  assert.match(raw,/--- PASS: TestBoundedSidecarDigest \(/);
  assert.match(raw,/--- PASS: TestClonePair \(/);
  for(const x of ['backup-corpus','backup-staged','backup-copied'])assert.ok(raw.includes('PAIR_CUT '+x+' refused'));
  assert.ok(raw.includes('PAIR_CUT backup-committed restored'));
}
function parse(file,profiles){
  const raw=read(file),groups={};
  for(const t of ['TestHandlerAuditTrace','TestSealLaneCapacityAndQuiet','TestStagedCleanupRespectsSeal']){
    assert.match(raw,new RegExp('--- PASS: '+t+' \\('));
  }
  assert.doesNotMatch(raw,/DATA RACE/);
  const tag='HASH_IO ';
  const rs=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  assert.equal(rs.length,profiles.length*4);
  for(const r of rs){
    const profile=r.arrival+'/'+r.seed,mode=r.maintenance;
    assert.ok(profiles.includes(profile)&&modes.includes(mode)&&r.width===4);
    const g=groups[profile]??={};
    assert.ok(!(mode in g));
    const s=g[mode]={};
    if(mode==='none')assert.equal(r.backups,null);
    else{
      assert.deepEqual(r.backups.map(b=>b.offer),offers);
      s.backups=r.backups.map(b=>{
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status!=='sealed'){
          assert.ok(['busy','expired','oversize'].includes(b.status)&&b.clean);
          return {status:b.status,onTime:false,completionNS:b.done-b.offer};
        }
        assert.ok(b.staged_bytes>0&&b.staged_bytes<=64*1024*1024&&b.hold_ns>0&&b.seal>=b.offer+65e6);
        assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
        assert.deepEqual(b.phases.map(p=>p.name),phaseNames);
        for(const [i,p] of b.phases.entries()){
          assert.ok(p.start>=(b.phases[i-1]?.end??b.began)&&p.end>=p.start&&p.end<=b.done);
        }
        const h=b.hash_io;
        const phases=Object.fromEntries(b.phases.map(p=>[p.name,p.end-p.start]));
        if(mode==='timer')assert.deepEqual(Object.values(h),[0,0,0,0]);
        else{
          assert.ok(h.bytes>0&&h.bytes<=b.staged_bytes&&h.reads>=Math.ceil(h.bytes/(256*1024)));
          assert.ok(h.read_ns>0&&h.sha256_ns>0&&h.read_ns+h.sha256_ns<=phases['hash-sidecar']);
        }
        return {status:b.status,onTime:b.done-b.offer<=1500e6,completionNS:b.done-b.offer,
          restoreNS:b.restore_ns,stagedBytes:b.staged_bytes,phases,hashIO:h};
      });
    }
    for(const [k,n,deadline] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const xs=r[k];
      assert.equal(xs.length,n);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const successful=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(successful,r.durable[k]);
      const near=xs.filter(x=>offers.some(o=>x.offer>=o&&x.offer<o+400e6));
      assert.ok(near.length>0);
      s[k]={offered:n,successful,missed:xs.filter(x=>x.status!==200||x.done-x.offer>deadline).length,
        p99NS:pct(xs.map(x=>x.done-x.offer),.99),nearP99NS:pct(near.map(x=>x.done-x.offer),.99)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,modes.length);
  return groups;
}
const ordinary=parse('ordinary',['steady/578419','steady/767267','burst/578419','burst/767267']);
const race=parse('race',['burst/578419']);
const gates=Object.fromEntries(modes.slice(1).map(m=>[m,Object.fromEntries(Object.entries(ordinary).map(([k,g])=>{
  const s=g[m],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const captureRelative=s.capture.p99NS<=1.05*base.capture.p99NS;
  const recallRelative=s.recall.p99NS<=1.05*base.recall.p99NS;
  const onTime=s.backups.filter(x=>x.onTime).length;
  return [k,{absolute,captureRelative,recallRelative,onTime,joint:absolute&&captureRelative&&recallRelative&&onTime===6}];
}))]));
const profile=Object.fromEntries(modes.slice(1).map(m=>{
  const bs=Object.values(ordinary).flatMap(g=>g[m].backups).filter(x=>x.status==='sealed');
  const keys={combined:x=>x.phases['hash-sidecar'],completion:x=>x.completionNS};
  if(m!=='timer')Object.assign(keys,{read:x=>x.hashIO.read_ns,sha:x=>x.hashIO.sha256_ns,reads:x=>x.hashIO.reads});
  return [m,Object.fromEntries(Object.entries(keys).map(([k,fn])=>{
    const ns=bs.map(fn);
    return [k,{n:ns.length,median:pct(ns,.5),p95:pct(ns,.95)}];
  }))];
}));
console.log(JSON.stringify({ordinary,race,gates,profile},null,2));
