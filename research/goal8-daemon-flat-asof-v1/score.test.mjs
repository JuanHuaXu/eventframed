import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_FLAT_ASOF_RESULTS??here;
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
const tag='DAEMON_WAVE ';
function changed(change,check){
  const tmp=mkdtempSync(join(tmpdir(),'ef-flat-asof-score-'));
  try{
    const lines=raw.split('\n');
    const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake-pair-flat-asof-boot');
    assert.ok(i>=0);
    const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
    writeFileSync(join(tmp,'contract.txt'),lines.join('\n'));
    for(const f of ['controls.txt','graph-controls.txt','checkpoint-controls.txt'])
      writeFileSync(join(tmp,f),readFileSync(join(dir,f)));
    check(spawnSync(process.execPath,[join(here,'score.mjs'),tmp],{encoding:'utf8'}));
  }finally{rmSync(tmp,{recursive:true});}
}
test('rejects corpus drift after restart',()=>changed(r=>{r.NativeAfter.Digest='1'.repeat(64);},r=>{
  assert.notEqual(r.status,0);
  assert.match(r.stderr,/mismatched vectors or cutoff/);
}));
test('rejects future or retired visibility failure',()=>changed(r=>{r.HeavyNegative.retired=false;},r=>{
  assert.notEqual(r.status,0);
  assert.match(r.stderr,/retired/);
}));
test('rejects retimed foreground work',()=>changed(r=>{r.Offers[0].Offer++;},r=>{
  assert.notEqual(r.status,0);
  assert.match(r.stderr,/retimed offer/);
}));
for(const [label,change,gate] of [
  ['an unexercised filter',r=>{r.NativeBefore.FlatAsOf.Filtered=0;},'exercised'],
  ['a hidden fallback',r=>{r.NativeBefore.FlatAsOf.Fallbacks++;},'exercised'],
  ['missing oracle parity',r=>{r.NativeAfter.LiveExact=11;},'relative'],
]){
  test('cannot promote '+label,()=>changed(change,r=>{
    assert.equal(r.status,0,r.stderr);
    const a=JSON.parse(r.stdout).gates[208593690].small;
    assert.equal(a[gate],false);
    assert.equal(a.historical,false);
  }));
}
