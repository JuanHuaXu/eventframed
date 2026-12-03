import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_GRAPH_PAIR_RESULTS??here;
const graph=readFileSync(join(dir,'graph-controls.txt'),'utf8'),controls=readFileSync(join(dir,'controls.txt'),'utf8');
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
const tag='DAEMON_WAVE ';
for(const [name,change,proof,pattern] of [
  ['a missing fast-path witness',r=>{r.Background.LabGraphHits=0;},graph,/no graph pair coverage/],
  ['a missing packet control',()=>{},graph.replace(/^.*PASS: TestResearchDaemonGraphPair\/pair-delete-reinsert.*$/m,''),/missing directed packet control/],
  ['a missing replay',r=>{r.Replayed--;},graph,/959 !== 960/],
  ['retimed load',r=>{r.Offers[0].Offer++;},graph,/retimed offer/]
]){
  test('rejects '+name,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-graph-pair-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-off-pair');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      change(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      writeFileSync(join(scratch,'graph-controls.txt'),proof);
      writeFileSync(join(scratch,'controls.txt'),controls);
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
