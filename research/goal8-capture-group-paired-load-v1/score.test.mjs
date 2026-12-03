import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const src=process.env.CAPTURE_LOG_DIR??here;
function read(name){
  const path=join(src,name+'.txt');
  try{return readFileSync(path,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(path+'.gz')).toString('utf8');}
}
const tag='CAPTURE_GROUP ';
const lines=read('ordinary').split('\n');
const i=lines.findIndex(l=>l.startsWith(tag));
for(const [name,mutate,message] of [
  ['future audit receipt',r=>{r.audit[0].lsn=r.capture_receipts.at(-1).lsn;},/audit receipt mismatch/],
  ['duplicate durable publication',r=>{r.capture_receipts[1].ids[0]=r.capture_receipts[0].ids[0];},/!seen.has/],
  ['broken snapshot increment',r=>{r.capture_receipts[1].version+=1;},/capture snapshot increment/],
]){
  test(name,()=>{
    const tmp=mkdtempSync(join(tmpdir(),'capture-group-fault-'));
    try{
      for(const k of ['control','control-race','race'])writeFileSync(join(tmp,k+'.txt'),read(k));
      const data=JSON.parse(lines[i].slice(tag.length));
      mutate(data);
      const changed=lines.slice();
      changed[i]=tag+JSON.stringify(data);
      writeFileSync(join(tmp,'ordinary.txt'),changed.join('\n'));
      const p=spawnSync(process.execPath,[join(here,'score.mjs'),tmp],{encoding:'utf8'});
      assert.notEqual(p.status,0);
      assert.match(p.stderr,message);
    }finally{rmSync(tmp,{recursive:true});}
  });
}
