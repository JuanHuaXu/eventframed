import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyze } from './analyze.mjs';

const fixture = (tx, checkpoints = []) => ({ burstTrace: { enabled: true, tx }, checkpoints });

test('detects an index-dominated commit without treating a missing sync as zero', () => {
  const report = analyze(fixture([
    ['commit', 10, 110], ['index-rebuild', 11, 94],
    ['wal-sync', 120, 150],
  ])).measurements[0];
  assert.deepEqual(report.dominantSubphases, ['index-rebuild']);
  assert.equal(report.phases['wal-sync'], null);
  assert.equal(report.phases['storage-commit'], null);
});

test('keeps nested storage and sync phases separate and flags checkpoint overlap', () => {
  const report = analyze(fixture([
    ['receipt-commit', 10, 110], ['storage-commit', 11, 109], ['wal-sync', 12, 102],
  ], [{ relativeStartMs: 20, elapsedUs: 1000 }])).measurements[0];
  assert.deepEqual(report.dominantSubphases, ['storage-commit']);
  assert.equal(report.phases['wal-sync'], 90);
  assert.equal(report.checkpointOverlap, true);
});

test('does not assign a child to overlapping possible parent spans', () => {
  const { measurements } = analyze(fixture([
    ['commit', 10, 110], ['receipt-commit', 0, 115], ['index-rebuild', 15, 103],
  ]));
  assert(measurements.every(p => p.ambiguousSubphases === 1 && p.phases['index-rebuild'] === null));
});
