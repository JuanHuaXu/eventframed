import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url));
const src=process.env.CAPTURE_SOAK_LOG_DIR??here;
function read(name){
  const f=join(src,name+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
const baseline=Object.fromEntries(['control','control-race','ordinary','race'].map(k=>[k,read(k)]));
const tag='CAPTURE_SOAK ';
function replace(rows,filter,mutate){
  let updated=false;
  const result=rows.split('\n').map(s=>{
    if(updated||!s.startsWith(tag))return s;
    const row=JSON.parse(s.slice(tag.length));
    if(!filter(row))return s;
    mutate(row);
    updated=true;
    return tag+JSON.stringify(row);
  });
  assert.ok(updated);
  return result.join('\n');
}
const cases=[
  ['retimed offer','ordinary',s=>replace(s,()=>true,r=>{r.capture[0].offer++;}),/capture/],
  ['budget rejection inside both bounds','ordinary',s=>replace(s,r=>r.backups?.some(b=>b.restore_budget_rows),
    r=>{const b=r.backups.find(b=>b.restore_budget_rows);b.restore_budget_rows=1;b.restore_budget_bytes=1;}),/restore_budget_rows/],
  ['missing recovered journal','control',s=>s.replace('"journals":16','"journals":15'),/15 !== 16/],
];
for(const [name,k,mutate,error] of cases)test(name,()=>{
  const dir=mkdtempSync(join(tmpdir(),'capture-soak-score-'));
  try{
    for(const [key,str] of Object.entries(baseline))writeFileSync(join(dir,key+'.txt'),key===k?mutate(str):str);
    const r=spawnSync(process.execPath,[join(here,'score.mjs'),dir],{encoding:'utf8'});
    assert.notEqual(r.status,0);
    assert.match(r.stderr,error);
  }finally{rmSync(dir,{recursive:true});}
});
