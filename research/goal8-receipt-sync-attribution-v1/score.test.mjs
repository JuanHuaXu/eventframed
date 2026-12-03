import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const src=process.env.RECEIPT_LOG_DIR??here;
function read(name){
  const f=join(src,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
const tag='RECEIPT_SYNC ';
const lines=read('ordinary').trimEnd().split('\n');
const first=lines.findIndex(l=>l.startsWith(tag));
for(const [name,mutate,error] of [
  ['zero observed calls',s=>{s.fsync_calls=0;s.full_sync_calls=0;},/fs\+full>0/],
  ['span longer than its enclosing write',s=>{s.fsync_ns=1e9;},/syncNS<=execNS/],
  ['negative syscall duration',s=>{s.fsync_ns=-1;},/v>=0/],
]){
  test(name,()=>{
    const dir=mkdtempSync(join(tmpdir(),'receipt-score-fault-'));
    try{
      for(const x of ['control','control-race','race'])writeFileSync(join(dir,x+'.txt'),read(x));
      const row=JSON.parse(lines[first].slice(tag.length)), updated=lines.slice();
      const span=row.recall.flatMap(x=>x.trace?.journals??[]).find(j=>j.sync);
      assert.ok(span);
      mutate(span.sync);
      updated[first]=tag+JSON.stringify(row);
      writeFileSync(join(dir,'ordinary.txt'),updated.join('\n')+'\n');
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),dir],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,error);
    }finally{rmSync(dir,{recursive:true});}
  });
}
