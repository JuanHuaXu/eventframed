import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const read=name=>readFileSync(join(dir,name+'.txt'),'utf8');
for(const name of ['ordinary','race']){
  const raw=read(name);
  assert.doesNotMatch(raw,/DATA RACE/);
  for(const test of ['TestGenerationContracts','TestGenerationProcessCuts','TestWritesDuringPending','TestPendingRecovery']){
    assert.ok(raw.includes('--- PASS: '+test+' ('));
  }
  for(const cut of ['offlock-next-ready','pending-published','offlock-verified','offlock-published','corrupted-pending']){
    assert.ok(raw.includes('--- PASS: TestPendingRecovery/'+cut+' ('));
  }
}
const tag='PENDING_OVERLAP ';
const raw=read('ordinary');
assert.match(raw,/--- PASS: TestPendingOverlap \(/);
const rows=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
assert.equal(rows.length,6);
const matches={};
for(const r of rows){
  assert.ok([0,1,2].includes(r.Trial)&&['serial','offlock'].includes(r.Mode));
  assert.equal(r.Restored,296);
  for(const key of ['FenceNS','RotationNS','PutP99NS','WorstNS','OpenNS','ArchiveNS']){
    assert.ok(Number.isSafeInteger(r[key])&&r[key]>0,key);
  }
  assert.ok(r.FenceNS<=r.RotationNS&&r.WorstNS>=r.PutP99NS);
  assert.equal(r.VerifyNS>0,r.Mode==='offlock');
  const g=matches[r.Trial]??={};
  assert.ok(!(r.Mode in g));
  g[r.Mode]=r;
}
const compare=Object.fromEntries(Object.entries(matches).map(([i,g])=>{
  assert.equal(Object.keys(g).length,2);
  return [i,{fenceReduced:g.offlock.FenceNS<g.serial.FenceNS,putTailReduced:g.offlock.PutP99NS<g.serial.PutP99NS,
    totalRotationReduced:g.offlock.RotationNS<g.serial.RotationNS}];
}));
console.log(JSON.stringify({matches,compare},null,2));
