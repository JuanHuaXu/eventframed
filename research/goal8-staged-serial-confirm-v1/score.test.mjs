import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.env.SERIAL_CONFIRM_LOG_DIR??here;
function read(k){
  try{return readFileSync(join(dir,k+'.txt'),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,k+'.txt.gz'))).toString('utf8');
  }
}
const logs=Object.fromEntries(['ordinary','race','control','control-race'].map(k=>[k,read(k)]));
function replaceFirst(s,tag,fn){
  const lines=s.split('\n'),i=lines.findIndex(l=>l.startsWith(tag));
  assert.ok(i>=0);
  const row=JSON.parse(lines[i].slice(tag.length));
  fn(row);
  lines[i]=tag+JSON.stringify(row);
  return lines.join('\n');
}
for(const [name,key,tag,change,expected] of [
  ['lost pre-exit receipt','control','SERIAL_TIMED_RESTART ',r=>{r.journals--;},/recovery count mismatch/],
  ['accepted unsealed archive','control','SERIAL_TIMED_RESTART ',r=>{r.archive_restored=r.cut!=='archive-sealed';},/archive publication boundary mismatch/],
  ['retimed fresh demand','ordinary','WATER_LOAD ',r=>{r.recall[0].offer--;},/offered workload mismatch/],
]) test('rejects '+name,()=>{
  const work=mkdtempSync(join(tmpdir(),'serial-confirm-fault-'));
  try{
    for(const [k,s] of Object.entries(logs))writeFileSync(join(work,k+'.txt'),k===key?replaceFirst(s,tag,change):s);
    const p=spawnSync(process.execPath,[join(here,'score.mjs'),work],{encoding:'utf8'});
    assert.notEqual(p.status,0);
    assert.match(p.stderr,expected);
  }finally{rmSync(work,{recursive:true});}
});
