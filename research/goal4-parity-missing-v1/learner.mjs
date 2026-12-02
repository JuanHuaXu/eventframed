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

const width = 22;
let cellTable;
export const lookupBytes = 64 * width;

export function learner(interactions, delay, { stride = 1, snapshot = null, cached = false, repeated = false, selected = null } = {}) {
  assert(Number.isInteger(delay) && delay >= 1 && delay <= 32);
  assert(stride === 1 || stride === 4);
  const allMasks = experts(interactions);
  const masks = selected ? Array.from(selected, j => allMasks[j]) : allMasks;
  const e = masks.length, slots = Math.floor(delay / stride) + 1;
  const weights = new Float64Array(e).fill(1 / e);
  const positives = new Float64Array(2 * e), totals = new Float64Array(2 * e);
  const scores = new Float64Array(slots * e);
  const features = new Uint8Array(slots);
  const issuedAt = new Int32Array(slots).fill(-1);
  const probs = cached ? new Float64Array(2 * e) : null;
  const weighted = cached ? new Float64Array(2 * e) : null;
  if (cached && !cellTable) {
    const all = experts(true);
    cellTable = Uint8Array.from({ length: lookupBytes }, (_, i) => {
      const j = i % width;
      return 2 * j + parity(Math.floor(i / width) & all[j]);
    });
  }
  let dirty = true;
  let previousContext = -1, previousForecast = 0;
  let released = 0;
  let lastIssue = snapshot?.lastIssue ?? -1;
  let pairEpoch = 0;
  const firstPair = bitCount + 1;
  if (snapshot) {
    weights.set(snapshot.weights);
    positives.set(snapshot.positives);
    totals.set(snapshot.totals);
  }
  const slotFor = stride === 1 ? t => t % slots : t => Math.floor(t / stride) % slots;
  return {
    stateBytes: weights.byteLength + positives.byteLength + totals.byteLength + scores.byteLength +
      features.byteLength + issuedAt.byteLength + (probs?.byteLength ?? 0) + (weighted?.byteLength ?? 0) +
      (repeated ? 12 : 0) + (selected?.byteLength ?? 0),
    get released() { return released; },
    fork(t, cap = 15, scratch = null) {
      assert(interactions && !selected && t === lastIssue + 1 && Number.isInteger(cap) && cap >= 1 && cap <= 15);
      if (scratch) {
        if (!scratch.child) {
          scratch.owner = weights;
          scratch.cap = cap;
          scratch.indices = cap === 15 ? null : new Uint8Array(firstPair + cap);
          if (scratch.indices) {
            for (let i = 0; i < scratch.indices.length; i++) scratch.indices[i] = i;
            scratch.rank = new Uint8Array(15);
          }
          scratch.child = learner(true, delay, { stride: 4, cached, repeated, selected: scratch.indices });
        }
        assert(scratch.owner === weights && scratch.cap === cap);
        if (scratch.rank) {
          const { rank, indices } = scratch;
          for (let i = 0; i < rank.length; i++) {
            const j = i + firstPair;
            let k = i;
            while (k > 0 && weights[j] > weights[rank[k - 1]]) {
              rank[k] = rank[k - 1];
              k--;
            }
            rank[k] = j;
          }
          // Use original order for the same floating-point normalization and sum.
          let at = firstPair;
          for (let j = firstPair; j < e; j++)
            for (let k = 0; k < cap; k++) if (rank[k] === j) indices[at++] = j;
          assert.equal(at, indices.length);
        }
        scratch.child.reloadFork(t, weights, positives, totals);
        return scratch.child;
      }
      if (cap === 15)
        return learner(true, delay, { stride: 4, cached, repeated, snapshot: { lastIssue, weights, positives, totals } });
      const ranking = Array.from({ length: 15 }, (_, i) => i + firstPair);
      ranking.sort((a, b) => weights[b] - weights[a] || a - b);
      const kept = Uint8Array.from([
        ...Array.from({ length: firstPair }, (_, i) => i),
        ...ranking.slice(0, cap).sort((a, b) => a - b),
      ]);
      const w = Float64Array.from(kept, j => weights[j]);
      const norm = w.reduce((sum, v) => sum + v, 0);
      for (let j = 0; j < w.length; j++) w[j] /= norm;
      const project = values => Float64Array.from({ length: 2 * kept.length },
        (_, i) => values[2 * kept[i >> 1] + (i & 1)]);
      return learner(true, delay, { stride: 4, cached, repeated, selected: kept,
        snapshot: { lastIssue, weights: w, positives: project(positives), totals: project(totals) } });
    },
    reloadFork(t, sourceWeights, sourcePositives, sourceTotals) {
      assert(stride === 4 && interactions);
      lastIssue = t - 1;
      issuedAt.fill(-1);
      released = pairEpoch = 0;
      dirty = true;
      previousContext = -1;
      let sum = 0;
      for (let j = 0; j < e; j++) {
        const k = selected ? selected[j] : j;
        masks[j] = allMasks[k];
        weights[j] = sourceWeights[k];
        sum += weights[j];
        positives[2 * j] = sourcePositives[2 * k];
        positives[2 * j + 1] = sourcePositives[2 * k + 1];
        totals[2 * j] = sourceTotals[2 * k];
        totals[2 * j + 1] = sourceTotals[2 * k + 1];
      }
      if (selected) for (let j = 0; j < e; j++) weights[j] /= sum;
    },
    revisePairs(t, shrinkCells) {
      assert(interactions && t === lastIssue + 1 && t >= pairEpoch);
      pairEpoch = t;
      let sum = 0;
      for (let j = 0; j < e; j++) {
        if (j >= firstPair) {
          weights[j] *= .25;
          if (shrinkCells) for (const i of [2 * j, 2 * j + 1]) {
            positives[i] *= .25;
            totals[i] *= .25;
          }
        }
        sum += weights[j];
      }
      for (let j = 0; j < e; j++) weights[j] /= sum;
      dirty = true;
    },
    inspectPairCells: () => ({ positives: positives.slice(2 * firstPair), totals: totals.slice(2 * firstPair) }),
    expertMasks: () => masks.slice(),
    skip(t) {
      assert(t === lastIssue + 1 && t % 4 !== 0);
      lastIssue = t;
    },
    issue(t, x, eligible) {
      assert(t === lastIssue + 1 && Number.isInteger(x) && x >= 0 && x < 64);
      lastIssue = t;
      const slot = slotFor(t);
      if (eligible) {
        assert(t % stride === 0);
        assert(issuedAt[slot] < 0 || t - issuedAt[slot] > delay,
          'attempt to overwrite a live receipt');
        issuedAt[slot] = t;
        features[slot] = x;
      }
      let p = 0;
      if (cached) {
        if (dirty) {
          for (let i = 0; i < probs.length; i++) {
            probs[i] = (1 + positives[i]) / (2 + totals[i]);
            weighted[i] = weights[i >> 1] * probs[i];
          }
          dirty = false;
          previousContext = -1;
        }
        if (repeated && !eligible && x === previousContext) return previousForecast;
        const offset = x * width;
        for (let j = 0; j < e; j++) {
          const cell = selected ? 2 * j + (cellTable[offset + selected[j]] & 1) : cellTable[offset + j];
          if (eligible) scores[slot * e + j] = probs[cell];
          p += weighted[cell];
        }
        if (repeated) {
          previousContext = x;
          previousForecast = p;
        }
        return p;
      }
      for (let j = 0; j < e; j++) {
        const cell = 2 * j + parity(x & masks[j]);
        const pred = (1 + positives[cell]) / (2 + totals[cell]);
        if (eligible) scores[slot * e + j] = pred;
        p += weights[j] * pred;
      }
      return p;
    },
    release(t, issued, y) {
      const slot = slotFor(issued);
      assert(Number.isInteger(issued) && issued >= 0 && (y === 0 || y === 1));
      assert(t === lastIssue + 1 && t > issued && t <= issued + delay && issuedAt[slot] === issued,
        'release must match a live eligible receipt at the current tick');
      let sum = 0;
      for (let j = 0; j < e; j++) {
        if (j >= firstPair && issued < pairEpoch) {
          sum += weights[j];
          continue;
        }
        const error = scores[slot * e + j] - y;
        weights[j] *= Math.exp(-4 * error * error);
        sum += weights[j];
        const offset = features[slot] * width;
        const cell = !cached ? 2 * j + parity(features[slot] & masks[j]) :
          selected ? 2 * j + (cellTable[offset + selected[j]] & 1) : cellTable[offset + j];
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
      dirty = true;
      released++;
    },
  };
}
