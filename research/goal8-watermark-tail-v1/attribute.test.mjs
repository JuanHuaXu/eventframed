import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {attribute} from './attribute.mjs';

const raw = gunzipSync(readFileSync(new URL('../goal8-journal-watermark-v1/ordinary.txt.gz', import.meta.url))).toString('utf8');
function alter(fn) {
  let changed = false;
  return raw.split('\n').map(line => {
    if (changed || !line.startsWith('WATER_LOAD ')) return line;
    const r = JSON.parse(line.slice(11));
    if (r.seed !== 786433 || r.maintenance !== 'group-high-backup') return line;
    changed = true;
    fn(r);
    return 'WATER_LOAD ' + JSON.stringify(r);
  }).join('\n');
}

test('separates the phase overlap counts from the deadline misses', () => {
  const r = attribute(raw)[786433];
  assert.equal(r['group-high-backup'].ownMisses, 29);
  assert.equal(r['group-fixed-backup'].ownMisses, 0);
  assert.equal(r['group-high-backup'].mergeRows.at(-1), 900);
  assert.deepEqual(r['group-high-backup'].topExposure.mergeWorker, {atOffer: 21, overlaps: 24});
  assert.equal(r['group-high-backup'].topExposure.backupPrepare.overlaps, 0);
});

test('rejects mismatched offered times and reordered backup boundaries', () => {
  assert.throws(() => attribute(alter(r => { r.recall[0].offer--; })), /unmatched Recall schedule/);
  assert.throws(() => attribute(alter(r => { r.backups[0].seal = r.backups[0].staged - 1; })), /invalid clock bounds/);
});
