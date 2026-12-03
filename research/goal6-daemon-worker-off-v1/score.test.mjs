import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.env.EF_WORKER_OFF_RESULTS??here;
const controls=readFileSync(join(dir,'controls.txt'),'utf8'),tag='DAEMON_WAVE ';
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [name,policy,mutate,pattern] of [
  ['a tick in worker-off','fast-off',r=>{r.Background.LabTicks=1;},/worker-off must do no work/],
  ['a hidden nomination','fast-off',r=>{r.Background.dropped_total--;},/nominations not fully accounted/],
  ['a missing candidate/state subinterval','fast-off-trace',r=>{delete r.Offers.find(o=>o.Probe).Probe.Server.SnapshotRead;},/candidate\/state nested intervals overlap/],
  ['double counting a receipt interval','fast-wake-trace',r=>{
    const p=r.Offers.find(o=>o.Probe?.Journals?.length).Probe;
    p.Journals[0].journal_commit_ns=p.Server.Receipt+1;
  },/receipt nested intervals overlap/]
]){
  test('rejects '+name,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-worker-off-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy===policy);
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      mutate(row);
      lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      writeFileSync(join(scratch,'controls.txt'),controls);
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
