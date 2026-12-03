import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['none','timer','stagger','diagnostic'];
const offer=[805,1205,2405,2805,4005,4405].map(x=>x*1e6);
const phases=['clone','sync-corpus','sync-sidecar','hash-corpus','hash-sidecar','manifest'];
const pct=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
function read(name){
  const f=join(dir,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const file of ['control','control-race']){
  const s=read(file);
  assert.match(s,/--- PASS: TestClonePair \(/);
  for(const x of ['backup-corpus','backup-staged','backup-copied'])assert.ok(s.includes('PAIR_CUT '+x+' refused'));
  assert.ok(s.includes('PAIR_CUT backup-committed restored'));
}
function parse(file,profiles){
  const raw=read(file), groups={};
  for(const t of ['TestHandlerAuditTrace','TestSealLaneCapacityAndQuiet','TestStagedCleanupRespectsSeal']){
    assert.match(raw,new RegExp('--- PASS: '+t+' \\('));
  }
  assert.doesNotMatch(raw,/DATA RACE/);
  const tag='SEAL_PHASES ';
  const rs=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rs.length,profiles.length*modes.length);
  for(const r of rs){
    const profile=r.arrival+'/'+r.seed,mode=r.maintenance;
    assert.ok(profiles.includes(profile)&&modes.includes(mode)&&r.width===4);
    const g=groups[profile]??={};
    assert.ok(!(mode in g));
    const s=g[mode]={};
    if(mode==='none')assert.equal(r.backups,null);
    else{
      assert.deepEqual(r.backups.map(x=>x.offer),offer);
      s.backups=r.backups.map(b=>{
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status!=='sealed'&&b.status!=='diagnostic'){
          assert.ok(['busy','expired','oversize'].includes(b.status)&&b.clean);
          return {status:b.status,onTime:false,completionNS:b.done-b.offer,phases:{}};
        }
        assert.equal(b.status,mode==='diagnostic'?'diagnostic':'sealed');
        assert.ok(b.staged_bytes>0&&b.staged_bytes<=64*1024*1024&&b.hold_ns>0&&b.seal>=b.offer+65e6);
        if(b.status==='sealed')assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
        else assert.ok(b.clean&&b.restore_ns===0);
        assert.deepEqual(b.phases.map(p=>p.name),phases.slice(0,b.status==='diagnostic'?5:6));
        for(const [i,p] of b.phases.entries()){
          const previous=b.phases[i-1];
          assert.ok(p.start>=b.began&&p.end>=p.start&&p.end<=b.done);
          if(previous)assert.ok(p.start>=previous.end);
          if(mode==='stagger'&&[2,3,5].includes(i))assert.ok(p.start>=previous.end+8e6);
        }
        assert.ok(b.phases[0].end<=b.staged&&b.phases[1].start>=b.seal);
        return {status:b.status,onTime:b.status==='sealed'&&b.done-b.offer<=1500e6,completionNS:b.done-b.offer,
          holdNS:b.hold_ns,bytes:b.staged_bytes,restoreNS:b.restore_ns,
          phases:Object.fromEntries(b.phases.map(p=>[p.name,p.end-p.start]))};
      });
    }
    for(const [k,n,deadline] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const xs=r[k];
      assert.equal(xs.length,n);
      const success=xs.filter(x=>x.status===200).length;
      if(k!=='audit')assert.equal(success,r.durable[k]);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const near=xs.filter(x=>offer.some(o=>x.offer>=o&&x.offer<o+400e6));
      assert.ok(near.length>0);
      s[k]={offered:n,success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>deadline).length,
        p99NS:pct(xs.map(x=>x.done-x.offer),.99),nearP99NS:pct(near.map(x=>x.done-x.offer),.99)};
    }
    for(const a of r.audit)assert.equal(a.lsn,r.capture.filter(x=>x.status===200&&x.published<=a.enqueue).at(-1)?.lsn??r.start_lsn);
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,4);
  return groups;
}
const ordinary=parse('ordinary',['steady/612289','steady/873991','burst/612289','burst/873991']);
const race=parse('race',['burst/612289']);
const gates=Object.fromEntries(modes.slice(1).map(mode=>[mode,Object.fromEntries(Object.entries(ordinary).map(([k,g])=>{
  const s=g[mode],base=g.none;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  const captureRelative=s.capture.p99NS<=1.05*base.capture.p99NS;
  const recallRelative=s.recall.p99NS<=1.05*base.recall.p99NS;
  const onTime=s.backups.filter(x=>x.onTime).length;
  return [k,{absolute,captureRelative,recallRelative,onTime,joint:absolute&&captureRelative&&recallRelative&&onTime===6}];
}))]));
const profile=Object.fromEntries(modes.slice(1).map(mode=>[mode,Object.fromEntries(phases.map(p=>{
  const v=Object.values(ordinary).flatMap(g=>g[mode].backups.map(b=>b.phases[p])).filter(x=>x!==undefined);
  return [p,v.length?{n:v.length,medianNS:pct(v,.5),p95NS:pct(v,.95)}:null];
}))]));
console.log(JSON.stringify({ordinary,race,gates,profile},null,2));
