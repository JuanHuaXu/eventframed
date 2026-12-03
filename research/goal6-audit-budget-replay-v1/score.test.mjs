import assert from 'node:assert/strict';
import test from 'node:test';
import {project} from './score.mjs';

const burst = (delay, finish, apply, expired = false) => ({
  DelayMS: delay, Refused: 0, Expired: Number(expired), ApplyNS: apply * 1e6,
  AppliedNS: Array(expired ? 7 : 8).fill(finish * 1e6),
});

test('deadline includes equality and only one projected shortcut can rescue', () => {
  const r = project(burst(9, 23, 12), 60);
  assert.deepEqual([r.actual, r.readyOnly, r.noApply, r.noOther], [0, 8, 8, 0]);
  const s = project(burst(9, 23, 1), 60);
  assert.deepEqual([s.actual, s.readyOnly, s.noApply, s.noOther], [0, 8, 0, 8]);
  assert.equal(project(burst(9, 20, 11), 60).actual, 8);
});

test('retaining a late head or waiting for a long expiry blocks younger work', () => {
  assert.equal(project(burst(25, 30, 2), 60).floorBlocked, 8);
  assert.equal(project(burst(25, 30, 2), 60).readyRelative, 8);
  assert.equal(project(burst(-1, 63, 2, true), 60).floorBlocked, 7);
  assert.equal(project(burst(-1, 16, 2, true), 12).actual, 7);
});

test('refusals get no gains and impossible elapsed budgets fail closed', () => {
  const r = project({DelayMS: 3, Refused: 8, Expired: 0, ApplyNS: 0}, 60);
  assert.equal(r.actual + r.readyOnly + r.noApply + r.noOther, 0);
  assert.equal(r.refused, 8);
  assert.throws(() => project(burst(3, 8, 6), 60));
  const bad = burst(3, 8, 4);
  bad.AppliedNS[2]++;
  assert.throws(() => project(bad, 60));
});
