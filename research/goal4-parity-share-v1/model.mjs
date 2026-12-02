import assert from 'node:assert/strict';

const bitCount = 6;

export function experts(interactions) {
  const masks = [0];
  for (let i = 0; i < bitCount; i++) masks.push(1 << i);
  if (interactions) {
    for (let i = 0; i < bitCount; i++) {
      for (let j = i + 1; j < bitCount; j++) masks.push((1 << i) | (1 << j));
    }
  }
  return masks;
}

function parity(value) {
  let out = 0;
  for (; value; value &= value - 1) out ^= 1;
  return out;
}

export function learner(interactions, delay) {
  assert(Number.isInteger(delay) && delay >= 1 && delay <= 32);
  const masks = experts(interactions);
  const e = masks.length, slots = delay + 1;
  const weights = new Float64Array(e).fill(1 / e);
  const positives = new Float64Array(2 * e), totals = new Float64Array(2 * e);
  const scores = new Float64Array(slots * e);
  const features = new Uint8Array(slots);
  const issuedAt = new Int32Array(slots).fill(-1);
  let released = 0;
  let lastIssue = -1;
  return {
    stateBytes: weights.byteLength + positives.byteLength + totals.byteLength + scores.byteLength +
      features.byteLength + issuedAt.byteLength,
    get released() { return released; },
    issue(t, x, eligible) {
      assert(t === lastIssue + 1 && Number.isInteger(x) && x >= 0 && x < 64);
      lastIssue = t;
      const slot = t % slots;
      if (eligible) {
        assert.equal(issuedAt[slot], -1, 'non-released receipt beyond delay cap');
        issuedAt[slot] = t;
        features[slot] = x;
      }
      let p = 0;
      for (let j = 0; j < e; j++) {
        const cell = 2 * j + parity(x & masks[j]);
        const pred = (1 + positives[cell]) / (2 + totals[cell]);
        if (eligible) scores[slot * e + j] = pred;
        p += weights[j] * pred;
      }
      return p;
    },
    release(t, issued, y) {
      const slot = issued % slots;
      assert(Number.isInteger(issued) && issued >= 0 && (y === 0 || y === 1));
      assert(t === lastIssue + 1 && t === issued + delay && issuedAt[slot] === issued,
        'release must match one eligible receipt at its frozen delivery tick');
      let sum = 0;
      for (let j = 0; j < e; j++) {
        const error = scores[slot * e + j] - y;
        weights[j] *= Math.exp(-4 * error * error);
        sum += weights[j];
        const cell = 2 * j + parity(features[slot] & masks[j]);
        positives[2 * j] *= .96;
        positives[2 * j + 1] *= .96;
        totals[2 * j] *= .96;
        totals[2 * j + 1] *= .96;
        positives[cell] += y;
        totals[cell]++;
      }
      for (let j = 0; j < e; j++) {
        const w = weights[j] / sum;
        weights[j] = .98 * w + .02 * (1 - w) / (e - 1);
      }
      issuedAt[slot] = -1;
      released++;
    },
  };
}
