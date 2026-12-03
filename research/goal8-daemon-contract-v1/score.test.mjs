import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const source=process.env.DAEMON_CONTRACT_LOG_DIR??here;
const tag='DAEMON_WAVE ';
function read(){
  try{return readFileSync(join(source,'contract.txt'),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(source,'contract.txt.gz'))).toString('utf8');
  }
}
const raw=read();
for(const [name,change,expected] of [
  ['retimed HTTP offer',r=>{r.Offers.find(x=>x.Op==='capture').Offer++;},/retimed offer/],
  ['lost durable Capture',r=>{r.Replayed--;},/missing acknowledged Capture replay/],
  ['missing restored archive',r=>{r.Archives--;},/missing exact paired archive/],
]){
  test('rejects '+name,()=>{
    const work=mkdtempSync(join(tmpdir(),'daemon-contract-fault-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='serial');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      change(row);
      lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(work,'contract.txt'),lines.join('\n'));
      const p=spawnSync(process.execPath,[join(here,'score.mjs'),work],{encoding:'utf8'});
      assert.notEqual(p.status,0);
      assert.match(p.stderr,expected);
    } finally {
      rmSync(work,{recursive:true});
    }
  });
}
