import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_BOOT_TRACE_RESULTS??here;
const tag='DAEMON_WAVE ';
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [label,change,pattern] of [
  ['a missing corpus marker',r=>{delete r.BootStages.native_end;},/missing or unexpected startup markers/],
  ['a backwards generation clock',r=>{r.BootStages.generation_end=r.BootStages.generation_begin-1;},/non-monotone startup chronology/],
  ['an acknowledgment before readiness',r=>{r.FreshNS=r.ReadyNS-1;},/r.ReadyNS<=r.FreshNS/],
  ['missing replay evidence',r=>{r.Replayed--;},/959 !== 960/],
]){
  test('rejects '+label,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-daemon-restart-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake-loaded-pair-boot');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      for(const name of ['controls.txt','graph-controls.txt'])writeFileSync(join(scratch,name),readFileSync(join(dir,name)));
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
