import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const parentLabels = new Set(['commit', 'receipt-commit']);
const subphaseLabels = new Set([
  'collection-lock', 'transaction-state', 'storage-prepare', 'index-delta',
  'index-rebuild', 'storage-commit', 'transaction-publish',
]);
const childLabels = new Set([...subphaseLabels, 'engine', 'wal-sync']);

export function analyze(run) {
  assert.equal(run.burstTrace.enabled, true);
  const records = run.burstTrace.tx.map(([label, start, end]) => {
    assert(typeof label === 'string' && Number.isFinite(start) && Number.isFinite(end) && start <= end);
    return { label, start, end, ms: end - start };
  });
  const checkpoints = run.checkpoints.filter(c => c.relativeStartMs >= 0);
  const parents = records.filter(p => parentLabels.has(p.label));
  const children = records.filter(c => childLabels.has(c.label));
  const measurements = parents.filter(p => p.start >= 0 && p.ms >= 50).map(p => {
    const nested = children.filter(c => c.start >= p.start && c.end <= p.end);
    // A time-only join cannot distinguish nested records with multiple candidate owners.
    const unique = nested.filter(c => parents.filter(q => c.start >= q.start && c.end <= q.end).length === 1);
    const phases = Object.fromEntries([...childLabels].map(label => [
      label, unique.filter(c => c.label === label).reduce((max, c) => Math.max(max ?? 0, c.ms), null),
    ]));
    return {
      ...p,
      checkpointOverlap: checkpoints.some(c =>
        p.start < c.relativeStartMs + c.elapsedUs / 1000 && c.relativeStartMs < p.end),
      ambiguousSubphases: nested.length - unique.length,
      phases,
      dominantSubphases: [...subphaseLabels].filter(label => phases[label] !== null && phases[label] >= .8 * p.ms),
    };
  });
  return {
    records: records.length,
    originalRecords: records.filter(c => !subphaseLabels.has(c.label)).length,
    additionalRecords: records.filter(c => subphaseLabels.has(c.label)).length,
    measurements,
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  assert(process.argv.length > 2, 'pass compressed traces');
  console.log(JSON.stringify(process.argv.slice(2).map(path => ({
    path, ...analyze(JSON.parse(gunzipSync(readFileSync(path)))),
  })), null, 2));
}
