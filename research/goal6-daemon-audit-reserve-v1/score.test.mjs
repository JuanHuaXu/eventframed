import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_AUDIT_RESERVE_RESULTS??here;
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
const tag='DAEMON_WAVE ';
function changed(change,check){
  const tmp=mkdtempSync(join(tmpdir(),'ef-audit-reserve-score-'));
  try{
    const lines=raw.split('\n');
    const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake-pair-flat-asof-reserve-boot');
    assert.ok(i>=0);
    const row=JSON.parse(lines[i].slice(tag.length));change(row);lines[i]=tag+JSON.stringify(row);
    writeFileSync(join(tmp,'contract.txt'),lines.join('\n'));
    for(const f of ['controls.txt','graph-controls.txt','checkpoint-controls.txt'])
      writeFileSync(join(tmp,f),readFileSync(join(dir,f)));
    check(spawnSync(process.execPath,[join(here,'score.mjs'),tmp],{encoding:'utf8'}));
  }finally{rmSync(tmp,{recursive:true});}
}
for(const [label,change,message] of [
  ['forgotten nomination',r=>{r.Background.LabAuditCohorts[1].Nominated++;},/cohort nomination accounting/],
  ['unaccounted stale verdict',r=>{r.Background.LabAuditCohorts[1].Stale++;},/cohort outcome accounting/],
  ['shifted read',r=>{r.Offers.find(x=>x.Op==='audit').Offer++;},/retimed offer/],
  ['unbounded slots',r=>{r.Background.capacity++;},/AssertionError/],
  ['extra start credit',r=>{r.Background.LabTicks=0;},/AssertionError/],
]){
  test('rejects '+label,()=>changed(change,r=>{
    assert.notEqual(r.status,0);
    assert.match(r.stderr,message);
  }));
}
