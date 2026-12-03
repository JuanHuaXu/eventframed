import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_DELTA_INDEX_RESULTS??here;
const tag='DAEMON_WAVE ';
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [label,change,pattern] of [
  ['wrong persisted index type',r=>{r.NativeAfter.Kind='HNSW';},/hnsw.*flat|expected 'flat'/is],
  ['a changed vector corpus',r=>{r.NativeAfter.Digest='f'.repeat(64);},/recovered oracle corpus differs/],
  ['missing restart replay',r=>{r.Replayed--;},/959 !== 960/],
  ['a moved offer',r=>{r.Offers[0].Offer++;},/retimed foreground offer/],
]){
  test('rejects '+label,()=>{
    const path=mkdtempSync(join(tmpdir(),'ef-delta-index-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake-pair-flat-boot');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(path,'contract.txt'),lines.join('\n'));
      for(const f of ['controls.txt','graph-controls.txt','checkpoint-controls.txt'])writeFileSync(join(path,f),readFileSync(join(dir,f)));
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),path],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(path,{recursive:true});}
  });
}
