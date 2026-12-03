import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.env.FROZEN_SYNC_LOG_DIR??here;
const tag='WATER_LOAD ';
function read(k){
  try{return readFileSync(join(dir,k+'.txt'),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,k+'.txt.gz'))).toString('utf8');
  }
}
const logs=Object.fromEntries(['ordinary','race','control','control-race'].map(k=>[k,read(k)]));
for(const [name,change,expected] of [
  ['unjoined file',s=>{s.Completed--;},/joined without success/],
  ['third in-flight operation',s=>{s.Peak=3;},/flight cap exceeded/],
  ['impossible concurrent duration',s=>{s.SumNS=s.WallNS*s.Peak+1;},/invalid sync clock accounting/],
]){
  test('rejects '+name,()=>{
    const work=mkdtempSync(join(tmpdir(),'frozen-sync-fault-'));
    try{
      const lines=logs.ordinary.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).maintenance==='group-high-small-parallel-backup');
      assert.ok(i>=0);
      const r=JSON.parse(lines[i].slice(tag.length));
      const b=r.backups.find(b=>b.status==='sealed'&&b.seal_trace.FrozenSync.Started>=2);
      assert.ok(b);
      change(b.seal_trace.FrozenSync);
      lines[i]=tag+JSON.stringify(r);
      for(const [k,s] of Object.entries(logs))writeFileSync(join(work,k+'.txt'),k==='ordinary'?lines.join('\n'):s);
      const p=spawnSync(process.execPath,[join(here,'score.mjs'),work],{encoding:'utf8'});
      assert.notEqual(p.status,0);
      assert.match(p.stderr,expected);
    }finally{rmSync(work,{recursive:true});}
  });
}
