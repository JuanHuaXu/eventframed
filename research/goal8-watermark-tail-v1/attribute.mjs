import assert from 'node:assert/strict';
import {readFileSync, realpathSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const NS = 1e6;
const seeds = [414197, 786433];
const arms = ['group-fixed-backup', 'group-high', 'group-high-backup'];
const tag = 'WATER_LOAD ';
const stages = ['backupPrepare', 'backupWait', 'backupPostCallback', 'mergeWorker'];
const order = (start, end) => {
  assert.ok(Number.isSafeInteger(start) && Number.isSafeInteger(end) && 0 <= start && start <= end, 'invalid clock bounds');
};

function phases(row) {
  const out = Object.fromEntries(stages.map(k => [k, []]));
  assert.equal(row.backups?.length ?? 0, row.maintenance.endsWith('-backup') ? 24 : 0);
  for (const b of row.backups ?? []) {
    assert.equal(b.status, 'sealed');
    order(b.offer, b.began);
    order(b.began, b.staged);
    order(b.staged, b.seal);
    order(b.seal, b.done);
    out.backupPrepare.push([b.began, b.staged]);
    out.backupWait.push([b.staged, b.seal]);
    out.backupPostCallback.push([b.seal, b.done]);
  }
  for (const w of row.compaction) {
    order(w.Begin, w.End);
    assert.equal(w.Status, 'published');
    assert.equal(w.Compact.Inputs, 4);
    assert.ok(Number.isSafeInteger(w.Compact.Rows) && w.Compact.Rows > 0);
    order(0, w.Compact.Build);
    order(w.Compact.Build, w.End - w.Begin);
    out.mergeWorker.push([w.Begin, w.End]);
  }
  assert.equal(out.mergeWorker.length, row.maintenance === 'group-fixed-backup' ? 10 : 5);
  return out;
}

function timings(x) {
  assert.equal(x.status, 200);
  order(x.offer, x.enqueue);
  order(x.enqueue, x.start);
  order(x.start, x.done);
  return {offer: x.offer, end: x.done, latency: x.done - x.offer, dispatch: x.enqueue - x.offer,
    queue: x.start - x.enqueue, handler: x.done - x.start};
}

function exposed(xs, intervals) {
  return Object.fromEntries(stages.map(k => [k, {
    atOffer: xs.filter(x => intervals[k].some(([a, b]) => a <= x.offer && x.offer < b)).length,
    overlaps: xs.filter(x => intervals[k].some(([a, b]) => x.offer < b && a < x.end)).length,
  }]));
}

const percentile = (xs, q) => xs.slice().sort((a, b) => a - b)[Math.ceil(q * xs.length) - 1];
const measures = (xs) => Object.fromEntries(['latency', 'dispatch', 'queue', 'handler'].map(k => [
  k, {p50: percentile(xs.map(x => x[k]), .5), p99: percentile(xs.map(x => x[k]), .99)},
]));

export function attribute(raw) {
  const groups = new Map();
  for (const line of raw.split('\n').filter(l => l.startsWith(tag))) {
    const r = JSON.parse(line.slice(tag.length));
    assert.equal(r.arrival, 'mixed');
    assert.ok(seeds.includes(r.seed));
    if (!arms.includes(r.maintenance)) continue;
    const key = r.seed + '/' + r.maintenance;
    assert.ok(!groups.has(key), 'duplicate wave');
    groups.set(key, r);
  }
  return Object.fromEntries(seeds.map(seed => {
    const rows = Object.fromEntries(arms.map(arm => [arm, groups.get(seed + '/' + arm)]));
    assert.ok(arms.every(arm => rows[arm]), 'missing matched wave');
    const recalls = Object.fromEntries(arms.map(arm => [arm, rows[arm].recall.map(timings)]));
    const target = recalls['group-high-backup'];
    assert.equal(target.length, 2400);
    assert.equal(new Set(target.map(x => x.offer)).size, 2400);
    for (const arm of arms) assert.deepEqual(recalls[arm].map(x => x.offer), target.map(x => x.offer), 'unmatched Recall schedule');
    const top = target.slice().sort((a, b) => b.latency - a.latency || a.offer - b.offer).slice(0, 24);
    const missOffers = new Set(target.filter(x => x.latency > 100 * NS).map(x => x.offer));
    const topOffers = new Set(top.map(x => x.offer));
    return [seed, Object.fromEntries(arms.map(arm => {
      const row = rows[arm];
      const intervals = phases(row);
      const xs = recalls[arm];
      return [arm, {
        mergeRows: row.compaction.map(w => w.Compact.Rows),
        mergeBuildNS: row.compaction.map(w => w.Compact.Build),
        backupPostCallbackP95NS: row.backups ? percentile(row.backups.map(b => b.done - b.seal), .95) : null,
        allExposure: exposed(xs, intervals),
        matchedTop: measures(xs.filter(x => topOffers.has(x.offer))),
        topExposure: exposed(xs.filter(x => topOffers.has(x.offer)), intervals),
        ownMisses: xs.filter(x => x.latency > 100 * NS).length,
        matchedMissExposure: exposed(xs.filter(x => missOffers.has(x.offer)), intervals),
      }];
    }))];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const path = process.argv[2] ?? fileURLToPath(new URL('../goal8-journal-watermark-v1/ordinary.txt.gz', import.meta.url));
  console.log(JSON.stringify(attribute(gunzipSync(readFileSync(path)).toString('utf8')), null, 2));
}
