import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';

const here = fileURLToPath(new URL('.', import.meta.url));
const path = process.env.MERGE_LOAD_LOG_DIR ?? here;
function read(k) {
  try { return readFileSync(join(path,k+'.txt'),'utf8'); }
  catch(e) {
    if(e.code!=='ENOENT') throw e;
    return gunzipSync(readFileSync(join(path,k+'.txt.gz'))).toString('utf8');
  }
}
const tag = 'WATER_LOAD ';
const logs = Object.fromEntries(['control', 'control-race', 'ordinary', 'race'].map(k => [k, read(k)]));
for (const [name, change, expected] of [
  ['substituted window', r => {r.compaction.find(w => w.Status === 'published').Compact.Start++;}, /expected contiguous slice/],
  ['altered selection byte count', r => {r.compaction.find(w => w.Status === 'published').Compact.InputBytes++;}, /selected bytes disagree/],
  ['retimed Recall', r => {r.recall[0].offer--;}, /offered workload mismatch/],
]) test('rejects '+name, () => {
  const scratch = mkdtempSync(join(tmpdir(),'merge-window-score-'));
  try {
    const lines = logs.ordinary.split('\n');
    const i = lines.findIndex(l => l.startsWith(tag) && JSON.parse(l.slice(tag.length)).maintenance === 'group-high-small-backup');
    assert.ok(i >= 0);
    const r = JSON.parse(lines[i].slice(tag.length));
    change(r);
    lines[i] = tag + JSON.stringify(r);
    for (const [k, text] of Object.entries(logs)) writeFileSync(join(scratch,k+'.txt'),k==='ordinary'?lines.join('\n'):text);
    const p = spawnSync(process.execPath,[join(here,'score.mjs'),scratch],{encoding:'utf8'});
    assert.notEqual(p.status, 0);
    assert.match(p.stderr, expected);
  } finally {
    rmSync(scratch,{recursive:true});
  }
});
