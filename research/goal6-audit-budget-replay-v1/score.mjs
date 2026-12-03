import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const ms = 1e6;
const deadline = 20 * ms;
const prefix = 'SOURCE_DELAY_WAVE ';
const nonnegative = n => Number.isSafeInteger(n) && n >= 0;

export function project(b, lease) {
  assert([12, 30, 60].includes(lease));
  assert(Number.isSafeInteger(b.DelayMS) && b.DelayMS >= -1);
  assert([0, 8].includes(b.Refused) && [0, 1].includes(b.Expired));
  assert(nonnegative(b.ApplyNS));
  const times = b.AppliedNS ?? [];
  assert.equal(times.length + b.Refused + b.Expired, 8);
  if (b.Refused) {
    assert.equal(b.ApplyNS, 0);
    return {actual: 0, readyOnly: 0, noApply: 0, noOther: 0, readyRelative: 0,
      refused: 8, expired: 0, floorBlocked: 0, slack: null, apply: null, other: null};
  }
  if (!b.Expired) assert(b.DelayMS >= 3 && b.DelayMS <= lease);
  const ready = Math.max(3, b.Expired ? lease : b.DelayMS) * ms;
  assert(times.every(t => nonnegative(t) && t === times[0]));
  const elapsed = times[0] - ready;
  assert(elapsed >= b.ApplyNS, 'application time exceeds elapsed post-ready budget');
  const other = elapsed - b.ApplyNS;
  const completions = cost => ready + cost <= deadline ? times.length : 0;
  return {actual: completions(elapsed), readyOnly: completions(0),
    noApply: completions(other), noOther: completions(b.ApplyNS),
    readyRelative: elapsed <= deadline ? times.length : 0,
    refused: 0, expired: b.Expired, floorBlocked: times.length - completions(0),
    slack: deadline - ready, apply: b.ApplyNS, other};
}

function summarize(rows) {
  const fields = ['actual', 'readyOnly', 'noApply', 'noOther', 'readyRelative', 'refused', 'expired', 'floorBlocked'];
  const sums = Object.fromEntries(fields.map(k => [k, rows.reduce((n, r) => n + r[k], 0)]));
  assert.equal(sums.readyOnly + sums.refused + sums.expired + sums.floorBlocked, rows.length * 8);
  assert(sums.actual <= Math.min(sums.noApply, sums.noOther));
  assert(sums.actual <= sums.readyRelative);
  assert(Math.max(sums.noApply, sums.noOther) <= sums.readyOnly);
  const eligible = rows.filter(r => r.slack !== null && r.slack >= 0);
  const quantile = (field, q) => eligible.map(x => x[field]).sort((a, b) => a - b)[Math.ceil(q * eligible.length) - 1] ?? null;
  return {offered: rows.length * 8, ...sums, eligibleBursts: eligible.length,
    budgetNS: Object.fromEntries(['slack', 'apply', 'other'].map(k => [k, [quantile(k, .5), quantile(k, .9)]]))};
}

function load(logs, validator) {
  const verified = JSON.parse(execFileSync(process.execPath, [validator, logs], {encoding: 'utf8'}));
  return ['ordinary', 'race'].flatMap(build => {
    const path = join(logs, build + '.txt');
    const log = existsSync(path) ? readFileSync(path, 'utf8') : gunzipSync(readFileSync(path + '.gz')).toString();
    const waves = log.split('\n').filter(s => s.startsWith(prefix)).map(s => JSON.parse(s.slice(prefix.length)));
    return [12, 30, 60].map(lease => {
      const arm = 'lease' + lease;
      const projected = waves.filter(w => w.Arm === arm).flatMap(w => {
        const rows = w.Audit.map(b => project(b, lease));
        const match = verified.waves.find(v => v.round === w.Round && v.arm === arm && v.build === build);
        assert.equal(summarize(rows).actual, match.headTimely + match.youngerTimely);
        return rows;
      });
      assert.equal(projected.length, 48);
      return {build, lease, ...summarize(projected)};
    });
  });
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const first = fileURLToPath(new URL('../goal6-source-delay-v1/', import.meta.url));
  const second = fileURLToPath(new URL('../goal6-source-timing-bound-v1/replay/', import.meta.url));
  const [archived, repeated, confirmation] = process.argv.slice(2);
  const validator = join(first, 'score.mjs');
  const fresh = join(fileURLToPath(new URL('.', import.meta.url)), 'fresh');
  console.log(JSON.stringify({
    archived: load(archived ?? first, validator),
    repeated: load(repeated ?? second, validator),
    ...(confirmation || existsSync(fresh) ? {freshRepeat: load(confirmation ?? fresh, validator)} : {}),
  }, null, 2));
}
