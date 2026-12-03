import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
const here=fileURLToPath(new URL('.',import.meta.url));
const src=process.env.PART_LOAD_LOG_DIR??here;
function read(k){
  const f=join(src,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
const records=Object.fromEntries(['ordinary','race','control','control-race'].map(k=>[k,read(k)]));
const tag='PART_LOAD ';
for(const [name,mutate,error] of [
  ['compaction queue denominator',r=>{r.compaction_drops++;},/compaction offer accounting/],
  ['incorrect reclaimed file count',r=>{r.parts_after_drain.RootSQLite.Files++;},/root file delta/],
  ['changed scheduled capture offer',r=>{r.capture[0].offer++;},/capture/],
])test(name,()=>{
  const dir=mkdtempSync(join(tmpdir(),'part-load-score-'));
  try{
    const lines=records.ordinary.split('\n');
    const at=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).maintenance==='group-compact-backup');
    assert.ok(at>=0);
    const r=JSON.parse(lines[at].slice(tag.length));
    mutate(r);
    lines[at]=tag+JSON.stringify(r);
    for(const [k,s] of Object.entries(records))writeFileSync(join(dir,k+'.txt'),k==='ordinary'?lines.join('\n'):s);
    const res=spawnSync(process.execPath,[join(here,'score.mjs'),dir],{encoding:'utf8'});
    assert.notEqual(res.status,0);
    assert.match(res.stderr,error);
  }finally{rmSync(dir,{recursive:true});}
});
