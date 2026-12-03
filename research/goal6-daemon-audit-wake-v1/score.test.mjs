import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';

const here = fileURLToPath(new URL('.',import.meta.url));
const dir = process.env.EF_WAKE_RESULTS ?? here;
const controls = readFileSync(join(dir,'controls.txt'),'utf8');
const tag = 'DAEMON_WAVE ';
let raw;
try {
  raw = readFileSync(join(dir,'contract.txt'),'utf8');
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
  raw = gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();
}
for (const [label, change, control, pattern] of [
  ['exceeding tick credits',r=>{r.Background.LabTicks=r.Background.LabDispatchAgeNS.length-1;r.Background.LabBusyTicks=0;},controls,/too many starts/],
  ['changed depth',r=>{r.Background.capacity=128;},controls,/q.capacity/],
  ['a missing nomination',r=>{r.Background.dropped_total--;},controls,/nominations not fully accounted/],
  ['a missing race check',()=>{},controls.replace(/^--- PASS: TestResearchAuditWakeBudget.*$/m,''),/TestResearchAuditWakeBudget/],
]) {
  test('rejects '+label,()=>{
    const scratch=mkdtempSync(join(tmpdir(),'ef-daemon-wake-score-'));
    try {
      const lines=raw.split('\n');
      const i=lines.findIndex(l=>l.startsWith(tag)&&JSON.parse(l.slice(tag.length)).Policy==='fast-wake8');
      assert.ok(i>=0);
      const row=JSON.parse(lines[i].slice(tag.length));
      change(row);
      lines[i]=tag+JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      writeFileSync(join(scratch,'controls.txt'),control);
      const result=spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    } finally {
      rmSync(scratch,{recursive:true});
    }
  });
}
