import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const prefixWidth = 8;
const deadline = 20;

export function burstBound(delay, recovered, limit = deadline) {
  assert(Number.isSafeInteger(delay) && delay >= -1);
  assert(Number.isFinite(limit) && limit >= 3);
  assert(typeof recovered === 'boolean');
  assert(!recovered || delay !== -1);
  const availableInTime = delay >= 0 && delay <= limit;
  const lateReturn = delay > limit;
  return {
    sourceLateOrAbsentHeads: Number(!availableInTime),
    relaxed: prefixWidth - Number(!availableInTime),
    preserveAllReturning: lateReturn ? 0 : prefixWidth - Number(!availableInTime),
    preserveObservedLateHeads: lateReturn && recovered ? 0 : prefixWidth - Number(!availableInTime),
  };
}

export function summarize(waves) {
  const totals = new Map();
  for (const {build, arm, heads, headTimely, youngerTimely} of waves) {
    assert.equal(heads.length, 12);
    const key = `${build}/${arm}`;
    if (!totals.has(key)) totals.set(key, {
      build, arm, waves: 0, offered: 0, actualTimely: 0,
      sourceLateOrAbsentHeads: 0, relaxed: 0, preserveAllReturning: 0,
      preserveObservedLateHeads: 0, unusedObservedPolicyCeiling: 0,
    });
    const t = totals.get(key);
    t.waves++;
    t.offered += heads.length * prefixWidth;
    const actual = headTimely + youngerTimely;
    let waveCeiling = 0;
    for (const {delay, recovered, timely} of heads) {
      if (timely) assert(recovered && delay >= 0 && delay <= deadline);
      const b = burstBound(delay, recovered);
      for (const [k, v] of Object.entries(b)) t[k] += v;
      waveCeiling += b.preserveObservedLateHeads;
    }
    assert(actual <= waveCeiling);
    t.actualTimely += actual;
    t.unusedObservedPolicyCeiling += waveCeiling - actual;
  }
  assert.equal(totals.size, 6);
  for (const t of totals.values()) assert.equal(t.waves, 4);
  return [...totals.values()];
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const source = fileURLToPath(new URL('../goal6-source-delay-v1/', import.meta.url));
  const logs = process.argv[2] ?? source;
  const report = JSON.parse(execFileSync(process.execPath, [source + 'score.mjs', logs], {encoding: 'utf8'}));
  console.log(JSON.stringify(summarize(report.waves), null, 2));
}
