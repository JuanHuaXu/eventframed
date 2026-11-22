import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { attribute } from './attribute.mjs';

test('attributes only the matching mutex and splits the receipt boundary', () => {
  const { bySite } = attribute({
    checkpoints: [{ relativeStartMs: 50, elapsedUs: 10000 }],
    burstTrace: {
      enabled: true, reportedDrops: 0,
      writers: [
        ['capture-write', 10, 25, 0, 10, 1, 20],
        ['delete-write', 28, 32, 0, 1, 1, null],
        ['capture-write', 45, 60, 0, 10, 1, null],
      ],
      locks: [
        ['graph-read', 5, 30, 35],
        ['snapshot-read', 40, 55, 58],
        ['search-event', 5, 30, 35],
        ['journal-read', 5, 14, 28],
      ],
    },
  });
  const g = bySite['graph-read'].offCheckpoint;
  assert.equal(g.waitMs, 25);
  assert.equal(g.preReceiptMs, 10);
  assert.equal(g.postReceiptMs, 5);
  assert.equal(g.deleteMs, 2);
  assert.equal(bySite['snapshot-read'].checkpoint.captureWithoutReceiptMs, 10);
  assert.equal(bySite['search-event'].offCheckpoint.matchedWaits, 0);
  assert.equal(bySite['journal-read'].offCheckpoint.waits, 0);
});

test('refuses contradictory exclusive ownership', () => {
  assert.throws(() => attribute({
    checkpoints: [],
    burstTrace: {
      enabled: true, reportedDrops: 0, locks: [],
      writers: [
        ['capture-write', 10, 30, 0, 10, 1, 20],
        ['delete-write', 28, 32, 0, 1, 1, null],
      ],
    },
  }));
});

test('the race-enabled storage witness actually records named post-receipt waits', () => {
  const lines = readFileSync(new URL('./witness.txt', import.meta.url), 'utf8').split('\n');
  const matching = lines.map(line => /^EF_WRITER_RECEIPT capture-write (\d+) (\d+) \d+ \d+ \d+ (\d+)$/.exec(line))
    .filter(Boolean).map(m => m.slice(1).map(Number))
    .filter(([a, b, receipt]) => a < receipt && b - receipt >= 80000);
  assert.equal(matching.length, 1);
  const [, end, receipt] = matching[0];
  for (const kind of ['snapshot-read', 'graph-read', 'search-event']) {
    const entry = lines.find(line => line.startsWith('EF_LOCK ' + kind + ' '));
    assert(entry, kind + ' missing');
    const [start, acquired, release] = entry.split(' ').slice(2).map(Number);
    assert(receipt <= start && start < end && end <= acquired && acquired <= release);
    assert(end - start >= 80000);
  }
});
