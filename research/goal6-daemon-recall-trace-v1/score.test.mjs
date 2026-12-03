import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.env.DAEMON_RECALL_TRACE_LOG_DIR??here;
const tag='DAEMON_WAVE ';
function read(){
 try{return readFileSync(join(dir,'contract.txt'),'utf8');}
 catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString('utf8');}
}
const raw=read();
for(const [name,mutate,pattern] of [
 ['impossible outer intervals',r=>{const o=r.Offers.find(o=>o.Probe);o.Probe.Server.HTTP=o.ClientNS+1;},/overlapping Recall trace phases/],
 ['double-counted receipt work',r=>{const o=r.Offers.find(o=>o.Probe?.Journals?.length);o.Probe.Journals[0].journal_commit_ns=o.Probe.Server.Receipt+1;},/nested receipt spans/],
 ['more busy ticks than total',r=>{r.Background.LabBusyTicks=r.Background.LabTicks+1;},/LabBusyTicks/],
]){
 test('rejects '+name,()=>{
  const path=mkdtempSync(join(tmpdir(),'ef-recall-trace-fault-'));
  try{
   const lines=raw.split('\n');
   const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Profile);
   assert.ok(i>=0);
   const r=JSON.parse(lines[i].slice(tag.length));
   mutate(r);
   lines[i]=tag+JSON.stringify(r);
   writeFileSync(join(path,'contract.txt'),lines.join('\n'));
   const got=spawnSync(process.execPath,[join(here,'score.mjs'),path],{encoding:'utf8'});
   assert.notEqual(got.status,0);
   assert.match(got.stderr,pattern);
  }finally{rmSync(path,{recursive:true});}
 });
}
