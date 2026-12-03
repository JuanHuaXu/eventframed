import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_FIRST_GROUP_RESULTS??here;
const tag='DAEMON_WAVE ';
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [label,change,pattern] of [
  ['a missing durable transaction mark',r=>{delete r.BootStages.tx_storage_durable;},/first Capture trace chronology/],
  ['the reply preceding publication',r=>{r.BootStages.capture_reply=r.BootStages.group_publish-1;},/first Capture trace chronology/],
  ['a missing exact replay',r=>{r.Replayed--;},/959 !== 960/],
  ['a moved maintenance offer',r=>{r.Checkpoint.Offer++;},/retimed checkpoint offer/],
]){
  test('rejects '+label,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-first-group-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).BootStages);
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      for(const name of ['checkpoint-controls.txt','graph-controls.txt','controls.txt'])writeFileSync(join(scratch,name),readFileSync(join(dir,name)));
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
