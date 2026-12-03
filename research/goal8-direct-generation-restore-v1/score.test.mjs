import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
const here=fileURLToPath(new URL('.',import.meta.url));
const src=process.env.DIRECT_RESTORE_LOG_DIR??here;
function read(name){
  const f=join(src,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
const raw=Object.fromEntries(['ordinary','race','control','control-race'].map(k=>[k,read(k)]));
const tag='DIRECT_RESTORE ';
function mutate(s,fn){
  let updated=false;
  const out=s.split('\n').map(l=>{
    if(updated||!l.startsWith(tag))return l;
    const r=JSON.parse(l.slice(tag.length));
    if(r.maintenance!=='group-direct-backup'||!r.backups?.some(b=>b.restore_ns>0))return l;
    fn(r.backups.find(b=>b.restore_ns>0));
    updated=true;
    return tag+JSON.stringify(r);
  });
  assert.ok(updated);
  return out.join('\n');
}
for(const [name,fn,re] of [
  ['sealed flag without verified restore',b=>{b.restore_ns=0;},/b.restore_ns>0/],
  ['missing allocation evidence',b=>{delete b.restore_alloc;},/b.restore_alloc>0/],
  ['inconsistent direct restore rejection',b=>{b.restore_budget_rows=3000;},/group-map-backup/],
])test(name,()=>{
  const dir=mkdtempSync(join(tmpdir(),'direct-restore-score-'));
  try{
    for(const [k,s] of Object.entries(raw))writeFileSync(join(dir,k+'.txt'),k==='ordinary'?mutate(s,fn):s);
    const result=spawnSync(process.execPath,[join(here,'score.mjs'),dir],{encoding:'utf8'});
    assert.notEqual(result.status,0);
    assert.match(result.stderr,re);
  }finally{rmSync(dir,{recursive:true});}
});
