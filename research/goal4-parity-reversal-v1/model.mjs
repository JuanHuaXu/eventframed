import assert from 'node:assert/strict';
import { learner } from '../goal4-parity-share-v1/model.mjs';

export function receiptGuard(veto) {
  const u = new Float64Array(8), s = new Float64Array(8);
  const harm = new Float64Array(2);
  let seen = 0, U = 0, S = 0;
  return {
    bytes: u.byteLength + s.byteLength + harm.byteLength,
    update(p, q, y) {
      const d = q - p, i = seen % u.length;
      const nextU = d * (y - p), nextS = d * d;
      U += nextU - u[i];
      S += nextS - s[i];
      u[i] = nextU;
      s[i] = nextS;
      harm[seen % 2] = nextS - 2 * nextU;
      seen++;
    },
    weight() {
      if (seen < 4 || S <= 1e-12 || veto && harm.every(h => h >= .015)) return 0;
      return Math.min(1, Math.max(0, (U - .008) / S));
    },
  };
}

export function traceGuard(data, delay, veto) {
  const p = learner(false, delay), q = learner(true, delay), guard = receiptGuard(veto);
  const slots = delay + 1;
  const a = new Float64Array(slots), b = new Float64Array(slots);
  const issued = new Float64Array(data.length);
  let pairWeight = 0;
  for (let t = 0; t < data.length; t++) {
    const old = t - delay;
    if (old >= 0 && old % 4 === 0) {
      const y = data[old].y;
      p.release(t, old, y);
      q.release(t, old, y);
      guard.update(a[old % slots], b[old % slots], y);
    }
    const x = data[t].features, eligible = t % 4 === 0;
    const base = p.issue(t, x, eligible), candidate = q.issue(t, x, eligible);
    if (eligible) {
      a[t % slots] = base;
      b[t % slots] = candidate;
    }
    const weight = guard.weight();
    pairWeight += weight;
    issued[t] = base + weight * (candidate - base);
  }
  assert.equal(p.released, q.released);
  return { issued, labels: p.released, pairWeight: pairWeight / data.length,
    stateBytes: p.stateBytes + q.stateBytes + guard.bytes + a.byteLength + b.byteLength };
}
