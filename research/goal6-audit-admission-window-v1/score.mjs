import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const d=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['separate','owned','fixed','quiet'];
const pct=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
function read(file,n){
  const s=readFileSync(join(d,file),'utf8');
  for(const t of ['TestAdmissionContract','TestPinnedIntegrity','TestLoadedPinnedAudit'])assert.ok(s.includes('--- PASS: '+t));
  const rows=s.split('\n').filter(x=>x.startsWith('AUDIT_WINDOW ')).map(x=>JSON.parse(x.slice(13)));
  assert.equal(rows.length,n);
  const by={};
  for(const r of rows){
    assert.ok(['steady','burst'].includes(r.arrival)&&['sparse','dense'].includes(r.shape)&&[70571,492377].includes(r.seed)&&modes.includes(r.mode));
    const group=by[[r.arrival,r.shape,r.seed].join('/')]??={};
    assert.ok(!(r.mode in group));
    for(const [k,n] of [['write',40],['read',100],['audit',12]]){
      assert.equal(r[k].length,n);
      for(const x of r[k])assert.ok(Number.isInteger(x.ns)&&x.ns>0);
    }
    let lsn=r.seed_lsn,pub=0;
    for(const x of r.write){
      assert.ok(x.lsn>lsn&&x.published_ns>pub);
      lsn=x.lsn;pub=x.published_ns;
    }
    for(const x of r.audit){
      assert.ok(x.capture_ns>0&&x.work_ns>0&&x.wait_ns>=0&&x.wait_ns<=x.work_ns);
      const at=r.write.filter(w=>w.published_ns<=x.capture_ns).at(-1)?.lsn??r.seed_lsn;
      assert.equal(at,x.lsn);
      assert.ok(Number.isInteger(x.busy_start)&&x.busy_start>=0);
      assert.ok(Number.isInteger(x.busy_offer)&&x.busy_offer>=0);
      assert.equal(x.measures.scans,r.mode==='separate'?12:2);
      assert.ok(x.measures.pin_ns>0&&x.measures.pin_ns<=x.work_ns);
      if(r.mode==='quiet')assert.equal(x.forced,x.busy_start>0);
      else assert.equal(x.forced,false);
    }
    const late=(k,t)=>r[k].filter(x=>x.ns>t).length;
    const tail=(k,p)=>pct(r[k].map(x=>x.ns),p);
    group[r.mode]={
      writeP99:tail('write',.99),readP99:tail('read',.99),auditP95:tail('audit',.95),
      writeLate:late('write',1e8),readLate:late('read',1e8),auditLate:late('audit',2e7),
      waitedP95:pct(r.audit.map(x=>x.wait_ns),.95),
      busyOffer:r.audit.filter(x=>x.busy_offer>0).length,busyStart:r.audit.filter(x=>x.busy_start>0).length,
      forced:r.audit.filter(x=>x.forced).length,scans:r.audit.reduce((s,x)=>s+x.measures.scans,0),
    };
  }
  for(const k of Object.values(by))assert.equal(Object.keys(k).length,4);
  return by;
}

const ordinary=read('ordinary.txt',32),race=read('race.txt',4);
assert.equal(Object.keys(ordinary).length,8);
assert.deepEqual(Object.keys(race),['burst/dense/70571']);
const gates=Object.fromEntries(modes.slice(1).map(m=>[
  m,Object.values(ordinary).filter(b=>{
    const a=b[m],ref=b.separate;
    return a.writeLate+a.readLate+a.auditLate===0&&a.writeP99<=1.05*ref.writeP99&&a.readP99<=1.05*ref.readP99;
  }).length,
]));
const summaries=Object.fromEntries(modes.map(m=>[m,Object.fromEntries([
  'writeLate','readLate','auditLate','busyOffer','busyStart','forced','scans',
].map(k=>[k,Object.values(ordinary).reduce((s,b)=>s+b[m][k],0)]))]));
const timingAgainstOwned=Object.fromEntries(['fixed','quiet'].map(m=>[m,Object.fromEntries(
  ['writeP99','readP99','auditP95'].map(k=>[k,Object.values(ordinary).map(b=>b[m][k]/b.owned[k])]),
)]));
console.log(JSON.stringify({ordinary,race,gates,summaries,timingAgainstOwned},null,2));
