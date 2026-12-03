import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_HEAVY_CHECKPOINT_RESULTS??here;
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
const tag='DAEMON_WAVE ';
function changed(change,check){
  const tmp=mkdtempSync(join(tmpdir(),'ef-heavy-cut-'));
  try{
    const lines=raw.split('\n');
    const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Checkpoint.Published);
    assert.ok(i>=0);
    const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
    writeFileSync(join(tmp,'contract.txt'),lines.join('\n'));
    for(const file of ['controls.txt','graph-controls.txt','checkpoint-controls.txt'])
      writeFileSync(join(tmp,file),readFileSync(join(dir,file)));
    check(spawnSync(process.execPath,[join(here,'score.mjs'),tmp],{encoding:'utf8'}));
  }finally{rmSync(tmp,{recursive:true});}
}
test('rejects swapped checkpoint treatment',()=>changed(r=>{r.Checkpoint.Published=false;},a=>{
  assert.notEqual(a.status,0);
}));
test('reports and rejects a cut mismatch as a promotion',()=>changed(r=>{
  r.Checkpoint.Snapshot.runtime_version+=100000;
},a=>{
  assert.equal(a.status,0,a.stderr);
  const g=JSON.parse(a.stdout).gates[208593690];
  assert.equal(g.sameCut,false);
  assert.equal(g.joint,false);
}));
test('rejects missing native retrieval parity',()=>changed(r=>{r.NativeAfter.LiveExact--;},a=>{
  assert.notEqual(a.status,0);
  assert.match(a.stderr,/11 !== 12/);
}));
test('uses publication completion from original offer',()=>changed(r=>{
  r.Checkpoint.Done=Math.max(r.Checkpoint.Done,r.Checkpoint.Offer+100000001);
},a=>{
  assert.equal(a.status,0,a.stderr);
  const g=JSON.parse(a.stdout).gates[208593690];
  assert.equal(g.request,false);
  assert.equal(g.joint,false);
}));
