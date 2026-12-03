import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const d=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const modes=['separate','exact','owned'];
function pct(a,p){const x=a.slice().sort((m,n)=>m-n);return x[Math.ceil(x.length*p)-1];}
function read(folder,name,n,extended){
  const raw=readFileSync(join(d,folder,name),'utf8');
  assert.match(raw,/--- PASS: TestPinnedIntegrity/);
  assert.match(raw,/--- PASS: TestLoadedPinnedAudit/);
  if(extended)assert.match(raw,/--- PASS: TestPinnedCapacityAndInvalidRow/);
  const rows=raw.split('\n').filter(s=>s.startsWith('PINNED_AUDIT ')).map(s=>JSON.parse(s.slice(13)));
  assert.equal(rows.length,n);
  const groups={};
  for(const x of rows){
    assert.ok(['sparse','dense'].includes(x.shape)&&[3125,83123].includes(x.seed)&&modes.includes(x.mode));
    const bank=groups[x.shape+'/'+x.seed]??={};
    assert.ok(!(x.mode in bank));
    for(const [k,count] of [['write',40],['read',100],['audit',12]]){
      assert.equal(x[k].length,count);
      for(const t of x[k])assert.ok(Number.isInteger(t.ns)&&t.ns>0);
    }
    let lsn=0;
    for(const t of x.write){assert.ok(Number.isSafeInteger(t.lsn)&&t.lsn>lsn);lsn=t.lsn;}
    const scans=x.mode==='owned'?2:x.mode==='exact'&&x.shape==='dense'?4:12;
    for(const t of x.audit){
      assert.ok(Number.isSafeInteger(t.lsn)&&t.lsn>0&&t.lsn<=lsn);
      assert.ok(t.work_ns>0&&t.measures.pin_ns>0&&t.measures.pin_ns<=t.work_ns);
      assert.equal(t.measures.scans,scans);
    }
    const ns=k=>x[k].map(t=>t.ns);
    bank[x.mode]={
      scans:scans*x.audit.length,
      writeLate:ns('write').filter(t=>t>1e8).length,
      readLate:ns('read').filter(t=>t>1e8).length,
      auditLate:ns('audit').filter(t=>t>2e7).length,
      writeP99:pct(ns('write'),.99),readP99:pct(ns('read'),.99),
      auditP95:pct(ns('audit'),.95),auditMedian:pct(ns('audit'),.5),
      pinP95:pct(x.audit.map(t=>t.measures.pin_ns),.95),
    };
  }
  for(const x of Object.values(groups))assert.equal(Object.keys(x).length,3);
  return groups;
}
const score=(folder,extended)=>{
  const ordinary=read(folder,'ordinary.txt',12,extended),race=read(folder,'race.txt',3,extended);
  assert.equal(Object.keys(ordinary).length,4);
  assert.deepEqual(Object.keys(race),['dense/3125']);
  const gates=Object.fromEntries(['exact','owned'].map(mode=>[mode,Object.values(ordinary).every(b=>{
    const a=b[mode];
    return a.writeLate===0&&a.readLate===0&&a.auditLate===0&&a.writeP99<=1.05*b.separate.writeP99&&a.readP99<=1.05*b.separate.readP99;
  })]));
  return {ordinary,race,gates};
};
console.log(JSON.stringify({screen:score('screen',false),replay:score('replay',true)},null,2));
