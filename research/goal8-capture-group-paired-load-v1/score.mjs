import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const arms=['single','group','single-backup','group-backup'];
const offers=[805,1205,2405,2805,4005,4405].map(n=>n*1e6);
function read(k){
  const f=join(dir,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const k of ['control','control-race']){
  const s=read(k);
  assert.doesNotMatch(s,/DATA RACE/);
  for(const t of ['TestResearchCaptureQueueGroupLifecycle','TestResearchCaptureGroupProcessCuts/before-commit',
    'TestResearchCaptureGroupProcessCuts/after-commit','TestInitialHandoffWaitDoesNotHoldCorpus',
    'TestGenerationNativePair','TestInitialAuthorityProcessCuts','TestProofRetainsOfferBoundary']){
    assert.ok(s.includes('--- PASS: '+t+' ('),t);
  }
}
const pct=(a,q)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(q*a.length)-1]:null;
function captureAccounting(r,cap){
  let lsn=r.start_lsn, prior=-1, version;
  const seen=new Map(), sizes=Array(cap).fill(0);
  const p=r.capture_receipts;
  for(const c of p){
    assert.ok(c.lsn>lsn&&c.at>=prior&&c.hold_ns>=c.tx_ns&&c.tx_ns>0);
    assert.ok(c.ids.length>0&&c.ids.length<=cap);
    if(version!==undefined)assert.equal(c.version,version+c.ids.length,'capture snapshot increment');
    for(const id of c.ids){
      assert.ok(!seen.has(id));
      seen.set(id,c);
    }
    sizes[c.ids.length-1]++;
    lsn=c.lsn;
    prior=c.at;
    version=c.version;
  }
  assert.equal(seen.size,r.durable.capture);
  for(const [i,x] of r.capture.entries()){
    const c=seen.get('cap-'+r.seed+'-'+String(i).padStart(3,'0'));
    assert.equal(Boolean(c),x.status===200);
    if(c)assert.ok(x.lsn===c.lsn&&x.published===c.at&&x.start<=c.at&&c.at<=x.done);
  }
  for(const a of r.audit){
    const want=p.findLast(x=>x.at<=a.enqueue)?.lsn??r.start_lsn;
    assert.equal(a.lsn,want,'audit receipt mismatch at original enqueue');
  }
  return {cap,transactions:p.length,sizes,multiRows:sizes.slice(1).reduce((n,x,i)=>n+x*(i+2),0),
    holdNS:p.reduce((n,x)=>n+x.hold_ns,0),txNS:p.reduce((n,x)=>n+x.tx_ns,0),
    maxHoldNS:Math.max(...p.map(x=>x.hold_ns))};
}
function parse(k,profiles){
  const raw=read(k),tag='CAPTURE_GROUP ',groups={};
  assert.match(raw,/--- PASS: TestHandlerAuditTrace \(/);
  assert.doesNotMatch(raw,/DATA RACE/);
  const rs=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
  assert.equal(rs.length,arms.length*profiles.length);
  for(const r of rs){
    const id=r.arrival+'/'+r.seed, arm=r.maintenance;
    assert.ok(profiles.includes(id)&&arms.includes(arm)&&r.width===4);
    const g=groups[id]??={};
    assert.ok(!g[arm]);
    assert.equal(r.rotations.length,3);
    const s=g[arm]={group:captureAccounting(r,arm.startsWith('group')?4:1)};
    if(!arm.endsWith('-backup')){
      assert.equal(r.backups,null);
      s.restored=null;
    }else{
      assert.deepEqual(r.backups.map(b=>b.offer),offers);
      s.restored=0;
      for(const b of r.backups){
        assert.ok(b.began>=b.offer&&b.done>=b.began);
        if(b.status==='sealed'){
          assert.ok(b.staged>=b.began&&b.seal>=b.offer+65e6&&b.done>=b.seal&&b.hold_ns>0);
          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);
          s.restored+=Number(b.done-b.offer<=1500e6);
        }else assert.ok(['busy','expired','oversize'].includes(b.status)&&b.clean);
      }
    }
    for(const [op,n,budget] of [['capture',240,1e8],['recall',600,1e8],['audit',72,2e7]]){
      const xs=r[op];
      assert.equal(xs.length,n);
      for(const x of xs)assert.ok(x.done>=x.enqueue&&x.enqueue>=x.offer);
      const success=xs.filter(x=>x.status===200).length;
      if(op!=='audit')assert.equal(success,r.durable[op]);
      s[op]={success,missed:xs.filter(x=>x.status!==200||x.done-x.offer>budget).length,
        p99NS:pct(xs.map(x=>x.done-x.offer),.99)};
    }
  }
  return groups;
}
const ordinary=parse('ordinary',['steady/108761','steady/699281','burst/108761','burst/699281']);
const race=parse('race',['burst/108761']);
const gates=Object.fromEntries(Object.entries(ordinary).map(([id,g])=>[id,Object.fromEntries(arms.map(arm=>{
  const s=g[arm],batchReference=g[arm.endsWith('-backup')?'single-backup':'single'];
  const noBackup=g[arm.startsWith('group')?'group':'single'];
  const noninferior=(b)=>s.capture.p99NS<=1.05*b.capture.p99NS&&s.recall.p99NS<=1.05*b.recall.p99NS;
  const absolute=s.capture.missed+s.recall.missed+s.audit.missed===0;
  return [arm,{absolute,vsCapOne:noninferior(batchReference),vsNoBackup:noninferior(noBackup),
    joint:absolute&&noninferior(batchReference)&&noninferior(noBackup)&&(s.restored===null||s.restored===6)}];
}))]));
console.log(JSON.stringify({ordinary,race,gates},null,2));
