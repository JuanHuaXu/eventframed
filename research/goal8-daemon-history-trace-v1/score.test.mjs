import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_HISTORY_TRACE_RESULTS??here;
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
const tag='DAEMON_WAVE ';
function changed(change,check){
  const tmp=mkdtempSync(join(tmpdir(),'ef-history-trace-score-'));
  try{
    const lines=raw.split('\n');
    const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Profile);
    assert.ok(i>=0);
    const row=JSON.parse(lines[i].slice(tag.length));
    change(row,row.Offers.find(o=>o.Op==='audit'&&o.Code===200));
    lines[i]=tag+JSON.stringify(row);
    writeFileSync(join(tmp,'contract.txt'),lines.join('\n'));
    for(const f of ['controls.txt','graph-controls.txt','checkpoint-controls.txt'])
      writeFileSync(join(tmp,f),readFileSync(join(dir,f)));
    check(spawnSync(process.execPath,[join(here,'score.mjs'),tmp],{encoding:'utf8'}));
  }finally{rmSync(tmp,{recursive:true});}
}
for(const [label,change,pattern] of [
  ['missing historical trace',(_r,o)=>{o.Probe=null;},/trace contamination or loss/],
  ['unaccounted extra scan',(_r,o)=>{o.Probe.Server.NativeSearches++;},/AssertionError/],
  ['nested time double counted',(_r,o)=>{o.Probe.Server.NativeSearch+=1e9;},/overlapping durations/],
  ['moved request',(_r,o)=>{o.Offer++;},/retimed offer/],
]){
  test('rejects '+label,()=>changed(change,r=>{
    assert.notEqual(r.status,0);
    assert.match(r.stderr,pattern);
  }));
}
test('reports a changed cutoff as a failed screen',()=>changed(r=>{
  r.Checkpoint.Snapshot.runtime_version+=100000;
},r=>{
  assert.equal(r.status,0,r.stderr);
  const x=JSON.parse(r.stdout).screens[208593690].observe;
  assert.equal(x.sameCut,false);
  assert.equal(x.pass,false);
}));
