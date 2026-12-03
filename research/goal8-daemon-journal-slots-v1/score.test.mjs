import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';

const here=fileURLToPath(new URL('.',import.meta.url)),dir=process.env.EF_JOURNAL_SLOTS_RESULTS??here;
const tag='DAEMON_WAVE ';
const slots=readFileSync(join(dir,'slot-controls.txt'),'utf8');
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
for(const [label,mutate,proof,pattern] of [
  ['an over-cap peak',r=>{r.Background.LabJournalPeak=3;},slots,/slot cap not exercised/],
  ['an omitted cancellation case',()=>{},slots.replace(/^.*PASS: TestResearchDaemonJournalSlots\/cancelled.*$/m,''),/missing directed slot control/],
  ['a missing exact replay',r=>{r.Replayed--;},slots,/959 !== 960/],
  ['an unaccounted audit offer',r=>{r.Background.dropped_total--;},slots,/nominations not fully accounted/]
]){
  test('rejects '+label,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-journal-slots-score-'));
    try{
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-off-slots');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      mutate(row);lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      writeFileSync(join(scratch,'slot-controls.txt'),proof);
      for(const name of ['controls.txt','graph-controls.txt'])writeFileSync(join(scratch,name),readFileSync(join(dir,name)));
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    }finally{rmSync(scratch,{recursive:true});}
  });
}
