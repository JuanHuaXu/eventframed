import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_HEAVY_QUERY_RESULTS??here;
const tag='DAEMON_WAVE ';
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}

function withChangedRow(change,check){
  const path=mkdtempSync(join(tmpdir(),'ef-heavy-query-score-'));
  try{
    const lines=raw.split('\n');
    const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake-pair-flat-boot');
    assert.ok(i>=0);
    const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
    writeFileSync(join(path,'contract.txt'),lines.join('\n'));
    for(const f of ['controls.txt','graph-controls.txt','checkpoint-controls.txt'])
      writeFileSync(join(path,f),readFileSync(join(dir,f)));
    check(spawnSync(process.execPath,[join(here,'score.mjs'),path],{encoding:'utf8'}));
  }finally{rmSync(path,{recursive:true});}
}

for(const [label,change,pattern] of [
  ['retired backfill returned',r=>{r.HeavyNegative.retired=false;},/retired/],
  ['changed oracle corpus',r=>{r.NativeAfter.Digest='f'.repeat(64);},/recovered vector corpus differs/],
  ['missing durable replay',r=>{r.Replayed--;},/960 !== 959/],
  ['rescheduled offer',r=>{r.Offers[0].Offer++;},/retimed offer/],
]){
  test('rejects '+label,()=>withChangedRow(change,result=>{
    assert.notEqual(result.status,0);
    assert.match(result.stderr,pattern);
  }));
}

test('counts even a prompt refusal against its original deadline',()=>{
  const original=spawnSync(process.execPath,[join(here,'score.mjs'),dir],{encoding:'utf8'});
  assert.equal(original.status,0,original.stderr);
  const control=JSON.parse(original.stdout).waves[208593690].smallFlat.service.recall;
  withChangedRow(r=>{
    const o=r.Offers.find(o=>o.Op==='recall'&&o.Code===200&&o.Done-o.Offer<=1e8);
    assert.ok(o);
    o.Code=409;o.Journal='';
    r.Background.enqueued_total--;
  },result=>{
    assert.equal(result.status,0,result.stderr);
    const changed=JSON.parse(result.stdout).waves[208593690].smallFlat.service.recall;
    assert.equal(changed.late,control.late+1);
    assert.equal(changed.served,control.served-1);
    assert.equal(changed.statusFailures[409],(control.statusFailures[409]??0)+1);
  });
});
