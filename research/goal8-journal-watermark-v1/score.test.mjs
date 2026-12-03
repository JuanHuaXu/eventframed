import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
const here=fileURLToPath(new URL('.',import.meta.url));
const src=process.env.WATER_LOAD_LOG_DIR??here;
function read(k){
  const f=join(src,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
const logs=Object.fromEntries(['ordinary','race','control','control-race'].map(k=>[k,read(k)]));
const tag='WATER_LOAD ';
for(const [name,pick,mutate,reason] of [
  ['early refusal copied stage',r=>r.backups?.some(b=>b.part_early),
    r=>{r.backups.find(b=>b.part_early).staged=1;},/early refusal reached a copied stage/],
  ['publication below watermark',r=>r.maintenance==='group-high-backup'&&r.compaction?.some(w=>w.Status==='published'),
    r=>{r.compaction.find(w=>w.Status==='published').Frozen=26;},/merge began below the watermark/],
]){
  test(name,()=>{
    const tmp=mkdtempSync(join(tmpdir(),'watermark-scoring-'));
    try{
      const lines=logs.ordinary.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&pick(JSON.parse(l.slice(tag.length))));
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      mutate(row);
      lines[i]=tag+JSON.stringify(row);
      for(const [k,s] of Object.entries(logs))writeFileSync(join(tmp,k+'.txt'),k==='ordinary'?lines.join('\n'):s);
      const run=spawnSync(process.execPath,[join(here,'score.mjs'),tmp],{encoding:'utf8'});
      assert.notEqual(run.status,0);
      assert.match(run.stderr,reason);
    }finally{rmSync(tmp,{recursive:true});}
  });
}
