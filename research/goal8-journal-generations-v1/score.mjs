import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const cuts=['next-ready','authority-published','archive-unsealed','archive-sealed'];
if(process.argv[3]!=='--initial')cuts.push('old-hashed');
const input=kind=>readFileSync(join(dir,kind+'.txt'),'utf8');
for(const name of ['ordinary','race']){
  const raw=input(name);
  assert.doesNotMatch(raw,/DATA RACE/);
  for(const test of ['TestGenerationContracts','TestGenerationProcessCuts']){
    assert.ok(raw.includes('--- PASS: '+test+' ('));
  }
  for(const cut of cuts){
    assert.ok(raw.includes('--- PASS: TestGenerationProcessCuts/'+cut+' ('));
  }
}
const tag='GENERATION_SCREEN ';
const raw=input('ordinary');
assert.match(raw,/--- PASS: TestJournalGenerationScreen \(/);
const rs=raw.split('\n').filter(x=>x.startsWith(tag)).map(x=>JSON.parse(x.slice(tag.length)));
assert.equal(rs.length,6);
const data={};
for(const r of rs){
  assert.ok([64,256,512].includes(r.Prefix)&&['single','segmented'].includes(r.Mode));
  assert.equal(r.Receipts,r.Prefix+16);
  assert.equal(r.Restored,r.Receipts/16);
  assert.equal(r.Refs,r.Mode==='single'?0:r.Prefix/32);
  for(const k of ['SealBytes','RestoreBytes','LastSealBytes','SealNS','RestoreNS','LastSealNS','FenceP99','PutP99','OpenNS']){
    assert.ok(Number.isSafeInteger(r[k])&&r[k]>0,k);
  }
  if(r.Mode==='single')assert.equal(r.RotationBytes+r.RotationNS,0);
  else for(const k of ['RotationBytes','RotationNS'])assert.ok(Number.isSafeInteger(r[k])&&r[k]>0,k);
  assert.ok(r.SealBytes>=r.LastSealBytes&&r.RestoreBytes>=r.SealBytes&&r.SealNS>=r.LastSealNS);
  const g=data[r.Prefix]??={};
  assert.ok(!(r.Mode in g));
  g[r.Mode]=r;
}
const gates={};
for(const [n,g] of Object.entries(data)){
  assert.equal(Object.keys(g).length,2);
  gates[n]={lessMaintenanceHash:g.segmented.SealBytes+g.segmented.RotationBytes<g.single.SealBytes,
    lessFinalHash:g.segmented.LastSealBytes<g.single.LastSealBytes};
}
console.log(JSON.stringify({data,gates},null,2));
