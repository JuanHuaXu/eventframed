import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { splitTails } from './analyze.mjs';

const fixture = name => JSON.parse(gunzipSync(readFileSync(new URL(name, import.meta.url))));
const replay = '../goal8-two-slot-user-replay-v2/run.json.gz';

test('agrees with the checkpoint verifier and accounts for all off-checkpoint routes', () => {
  const run = fixture(replay);
  const verified = JSON.parse(readFileSync(new URL('../goal8-two-slot-user-replay-v2/verified.json', import.meta.url)));
  const { checkpoint, offCheckpoint, byRoute } = splitTails(run);
  const arm = verified.byArm[0];
  assert.equal(checkpoint.count, arm.missesOverlappingCheckpoint);
  assert.equal(checkpoint.count + offCheckpoint.count, arm.misses);
  assert.equal(offCheckpoint.count, 14);
  assert.equal(byRoute.recall.offCheckpoint.count, 14);
  assert.deepEqual(offCheckpoint.remainderAtMost100, {
    primaryEventWait: 10, primaryWriteWait: 14, journalAdmissionWait: 5,
  });
});

test('moving checkpoints outside requests changes overlap, not the miss census', () => {
  const run = fixture(replay);
  for (const checkpoint of run.checkpoints) checkpoint.relativeStartMs = 1e6;
  const { checkpoint, offCheckpoint } = splitTails(run);
  assert.equal(checkpoint.count, 0);
  assert.equal(offCheckpoint.count, 25);
});

test('a clean off-checkpoint group has no estimable range', () => {
  const run = fixture('../goal8-two-slot-audit-toggle-v1/off.json.gz');
  const { checkpoint, offCheckpoint } = splitTails(run);
  assert.equal(checkpoint.count, 8);
  assert.equal(offCheckpoint.count, 0);
  assert.equal(offCheckpoint.lateRangeMs, null);
});

test('refuses unsupported and incomplete phase traces', () => {
  const run = fixture(replay);
  const missing = structuredClone(run);
  delete missing.phases.recall.tails[0].storeMs.primaryWriteWait;
  assert.throws(() => splitTails(missing), /missing or invalid timing/);
  const truncated = structuredClone(run);
  truncated.phases.recall.tails.pop();
  assert.throws(() => splitTails(truncated));
  const duplicated = structuredClone(run);
  duplicated.phases.recall.tails[1].slot = duplicated.phases.recall.tails[0].slot;
  assert.throws(() => splitTails(duplicated));
  run.timingMode = 'unsupported';
  assert.throws(() => splitTails(run));
});
