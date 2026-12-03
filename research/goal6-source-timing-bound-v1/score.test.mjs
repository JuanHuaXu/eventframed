import assert from 'node:assert/strict';
import {test} from 'node:test';
import {burstBound} from './score.mjs';

test('deadline includes evidence arriving exactly at the boundary in the optimistic ceiling', () => {
  assert.deepEqual(burstBound(20, true), {
    sourceLateOrAbsentHeads: 0, relaxed: 8, preserveAllReturning: 8,
    preserveObservedLateHeads: 8,
  });
});

test('a retained late head excludes all eight timely applications', () => {
  assert.deepEqual(burstBound(21, true), {
    sourceLateOrAbsentHeads: 1, relaxed: 7, preserveAllReturning: 0,
    preserveObservedLateHeads: 0,
  });
});

test('dropping a late head can make seven younger offers eligible in theory', () => {
  assert.deepEqual(burstBound(21, false), {
    sourceLateOrAbsentHeads: 1, relaxed: 7, preserveAllReturning: 0,
    preserveObservedLateHeads: 7,
  });
});

test('a never-returning head cannot be recovered and need not block the optimistic ceiling', () => {
  assert.throws(() => burstBound(-1, true));
  assert.deepEqual(burstBound(-1, false), {
    sourceLateOrAbsentHeads: 1, relaxed: 7, preserveAllReturning: 7,
    preserveObservedLateHeads: 7,
  });
});
