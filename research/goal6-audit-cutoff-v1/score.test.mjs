import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';

const here = fileURLToPath(new URL('.', import.meta.url));
const dir = process.env.EF_AUDIT_CUTOFF_RESULTS ?? here;
const control = readFileSync(join(dir, 'controls.txt'), 'utf8');
const tag = 'DAEMON_WAVE ';
function read() {
  try {
    return readFileSync(join(dir,'contract.txt'), 'utf8');
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    return gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();
  }
}
const raw = read();
for (const [name, change, dropControl, pattern] of [
  ['retimed demand', r => { r.Offers[0].Offer++; }, false, /retimed offer/],
  ['unaccounted nomination', r => { r.Background.dropped_total--; }, false, /nominations not fully accounted/],
  ['missing in-flight deletion control', () => {}, true, /missing directed control/],
  ['lost replay', r => { r.Replayed--; }, false, /959 !== 960/],
]) {
  test('rejects ' + name, () => {
    const scratch = mkdtempSync(join(tmpdir(), 'ef-audit-cutoff-score-'));
    try {
      const lines = raw.split('\n');
      const i = lines.findIndex(line => line.startsWith(tag));
      const row = JSON.parse(lines[i].slice(tag.length));
      change(row);
      lines[i] = tag + JSON.stringify(row);
      writeFileSync(join(scratch,'contract.txt'),lines.join('\n'));
      writeFileSync(join(scratch,'controls.txt'), dropControl ?
        control.replace(/^.*--- PASS: TestResearchAuditCutoff\/embedded\/delete\/after-read.*$/m,'') : control);
      const result = spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,pattern);
    } finally {
      rmSync(scratch,{recursive:true});
    }
  });
}
