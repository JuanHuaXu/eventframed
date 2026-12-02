import assert from "node:assert/strict";
import { learner, lookupBytes } from "../goal4-parity-missing-v1/learner.mjs";

const masks = [];
for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let k = j + 1; k < 6; k++) {
  masks.push((1 << i) | (1 << j) | (1 << k));
}
const width = masks.length;
export function parity(x) {
  x ^= x >>> 4;
  x ^= x >>> 2;
  x ^= x >>> 1;
  return x & 1;
}
const cells = Uint8Array.from({ length: 64 * width }, (_, i) =>
  2 * (i % width) + parity(Math.floor(i / width) & masks[i % width]));
const clip = (p, lo, hi) => Math.max(lo, Math.min(hi, p));

export function replay(data, receipts, arm, stop = data.length) {
  assert(["pair", "scout", "dense"].includes(arm));
  const base = learner(true, 32, { stride: 4, cached: true, repeated: true });
  const forecasts = new Float64Array(stop);
  if (arm === "pair") {
    for (let t = 0; t < stop; t++) {
      for (const issue of receipts[t]) base.release(t, issue, data[issue].y);
      forecasts[t] = base.issue(t, data[t].features, t % 4 === 0);
    }
    return { forecasts, labels: base.released, ticks: 0, bytes: base.stateBytes + lookupBytes };
  }
  const slots = 9;
  const totals = new Float64Array(width * 2);
  const sums = new Float64Array(width * 2);
  const gains = new Float64Array(width);
  const issuedPred = new Float64Array(slots * width);
  const issuedBase = new Float64Array(slots);
  const issuedAt = new Int32Array(slots).fill(-1);
  const active = new Uint8Array(width);
  let effective = 0, matured = 0, leader = -1, activeCount = 0;
  const estimate = (idx, p) => clip(p + clip(.65 * sums[idx] / (totals[idx] + 4), -.2, .2), 0, 1);
  let ticks = 0;
  for (let t = 0; t < stop; t++) {
    for (const issue of receipts[t]) {
      const y = data[issue].y, off = data[issue].features * width, slot = (issue >>> 2) % slots;
      assert(issuedAt[slot] === issue && issue < t);
      base.release(t, issue, y);
      const error = y - issuedBase[slot], baseLoss = error * error;
      for (let j = 0; j < width; j++) {
        const e = y - issuedPred[slot * width + j];
        gains[j] = .97 * gains[j] + baseLoss - e * e;
        const c = cells[off + j];
        for (let i = 2 * j; i < 2 * j + 2; i++) {
          totals[i] *= .97;
          sums[i] *= .97;
        }
        totals[c]++;
        sums[c] += error;
      }
      effective = .97 * effective + 1;
      matured++;
      issuedAt[slot] = -1;
    }
    if (receipts[t].length) {
      leader = -1;
      activeCount = 0;
      const minGain = .003 * effective;
      if (matured >= 12) for (let j = 0; j < width; j++) {
        if (gains[j] < minGain || Math.min(totals[2 * j], totals[2 * j + 1]) < 2) continue;
        if (leader < 0 || gains[j] > gains[leader]) leader = j;
        if (arm === "dense") active[activeCount++] = j;
      }
    }
    const off = data[t].features * width, due = t % 4 === 0;
    const p = base.issue(t, data[t].features, due);
    let prediction = p;
    if (leader >= 0) {
      ticks++;
      if (arm === "scout") prediction = estimate(cells[off + leader], p);
      else {
        let sum = 0;
        for (let i = 0; i < activeCount; i++) sum += estimate(cells[off + active[i]], p);
        prediction = sum / activeCount;
      }
    }
    forecasts[t] = prediction;
    if (due) {
      const slot = (t >>> 2) % slots;
      assert(issuedAt[slot] < 0 || t - issuedAt[slot] > 32);
      issuedAt[slot] = t;
      issuedBase[slot] = p;
      for (let j = 0; j < width; j++) issuedPred[slot * width + j] = estimate(cells[off + j], p);
    }
  }
  const bytes = base.stateBytes + lookupBytes + cells.byteLength +
    [totals, sums, gains, issuedPred, issuedBase, issuedAt, active].reduce((a, b) => a + b.byteLength, 0);
  return { forecasts, labels: base.released, ticks, bytes };
}
