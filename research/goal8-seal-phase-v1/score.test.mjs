import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.env.SEAL_PROFILE_LOG_DIR??here;
const tag='WATER_LOAD ';
function read(k){
  try{return readFileSync(join(dir,k+'.txt'),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,k+'.txt.gz'))).toString('utf8');
  }
}
const logs=Object.fromEntries(['control','control-race','ordinary','race'].map(k=>[k,read(k)]));
for(const [name,traced,change,expected] of [
  ['trace on the off arm',false,b=>{b.seal_trace={};},/trace leaked to control/],
  ['missing trace',true,b=>{delete b.seal_trace;},/missing successful seal trace/],
  ['phase overlap',true,b=>{b.seal_trace.PhaseNS[0]=b.seal_trace.TotalNS;},/overlapping measured phase durations/],
]){
  test('rejects '+name,()=>{
    const work=mkdtempSync(join(tmpdir(),'seal-profile-fault-'));
    try{
      const lines=logs.ordinary.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).maintenance.includes('-traced-')===traced);
      assert.ok(i>=0);
      const r=JSON.parse(lines[i].slice(tag.length));
      const b=r.backups.find(x=>x.status==='sealed');
      assert.ok(b);
      change(b);
      lines[i]=tag+JSON.stringify(r);
      for(const [k,s] of Object.entries(logs))writeFileSync(join(work,k+'.txt'),k==='ordinary'?lines.join('\n'):s);
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),work],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,expected);
    }finally{rmSync(work,{recursive:true});}
  });
}
