import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_CHECKPOINT_RESULTS??here;
const tag='DAEMON_WAVE ';
const cut=readFileSync(join(dir,'checkpoint-controls.txt'),'utf8');
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [label,change,proof,pattern] of [
  ['retiming maintenance',r=>{r.Checkpoint.Offer++;},cut,/retimed checkpoint offer/],
  ['not actually publishing the candidate',r=>{r.Checkpoint.Published=false;},cut,/false !== true/],
  ['an omitted interrupted cut',()=>{},cut.replace(/^.*PASS: TestResearchNativeCheckpoint\/interrupted.*$/m,''),/missing checkpoint cut/],
  ['a lost Capture replay',r=>{r.Replayed--;},cut,/959 !== 960/],
]){
  test('rejects '+label,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-native-checkpoint-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake-pair-checkpoint');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      writeFileSync(join(scratch,'checkpoint-controls.txt'),proof);
      for(const name of ['graph-controls.txt','controls.txt'])writeFileSync(join(scratch,name),readFileSync(join(dir,name)));
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
