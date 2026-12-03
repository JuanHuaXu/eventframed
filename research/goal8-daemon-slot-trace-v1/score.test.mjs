import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_SLOT_TRACE_RESULTS??here;
const tag='DAEMON_WAVE ';
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [label,change,pattern] of [
  ['permit acquired before encoding',r=>{
    const j=r.Offers.find(o=>o.Probe?.Journals?.length).Probe.Journals[0];
    j.slot_end=j.encoded-1;
  },/non-monotone receipt marks/],
  ['nested commit larger than insert',r=>{
    const o=r.Offers.find(o=>o.Probe?.Journals?.some(j=>j.insert_end));
    const j=o.Probe.Journals.find(j=>j.insert_end);
    j.journal_commit_ns=j.insert_end-j.insert_start+1;
  },/nested insert marks exceed insert/],
  ['a pause overlapping an attempt',r=>{
    const p=r.Offers.find(o=>o.Probe?.Journals?.length).Probe,j=p.Journals[0];
    p.Waits=[{start:j.enter,end:j.return}];
  },/overlapping attempt\/pause clocks/],
  ['retimed offers',r=>{r.Offers[0].Offer++;},/retimed offer/],
]){
  test('rejects '+label,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-slot-trace-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Profile);
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      change(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      for(const name of ['controls.txt','graph-controls.txt','slot-controls.txt'])writeFileSync(join(scratch,name),readFileSync(join(dir,name)));
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
