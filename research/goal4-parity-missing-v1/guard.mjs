import assert from 'node:assert/strict';
import { receiptGuard } from '../goal4-parity-reversal-v1/model.mjs';
import { learner } from './learner.mjs';

export function worstCaseWindow(size = 12) {
  assert(Number.isInteger(size) && size >= 1 && size <= 16);
  const id = new Int32Array(size).fill(-1);
  const u = new Float64Array(size), s = new Float64Array(size);
  let latest = -1, seen = 0, U = 0, S = 0;
  return {
    bytes: id.byteLength + u.byteLength + s.byteLength,
    issue(index, p, q) {
      assert(index === latest + 1);
      latest = index;
      const i = index % size, d = q - p;
      const lower = Math.min(-p * d, (1 - p) * d), separation = d * d;
      U += lower - u[i];
      S += separation - s[i];
      id[i] = index;
      u[i] = lower;
      s[i] = separation;
      seen++;
    },
    resolve(index, p, q, y) {
      const i = index % size;
      if (id[i] !== index) return;
      const actual = (q - p) * (y - p);
      U += actual - u[i];
      u[i] = actual;
    },
    stats: () => ({ U, S }),
    weight: () => seen < 4 || S <= 1e-12 ? 0 : Math.min(1, Math.max(0, (U - .008) / S)),
  };
}

export function simulate(data, schedule, arm, delayCap = 32) {
  const base = arm === 1 ? null : learner(false, delayCap);
  const pair = arm === 0 ? null : learner(true, delayCap);
  const arrivals = arm >= 2 ? receiptGuard(true) : null;
  const window = arm === 3 ? worstCaseWindow() : null;
  const a = arm >= 2 ? new Float64Array(delayCap + 1) : null;
  const b = arm >= 2 ? new Float64Array(delayCap + 1) : null;
  const forecasts = new Float64Array(data.length);
  let labels = 0, weightSum = 0, active = 0;
  for (let t = 0; t < data.length; t++) {
    for (const issue of schedule[t]) {
      const y = data[issue].y;
      base?.release(t, issue, y);
      pair?.release(t, issue, y);
      if (arrivals) {
        const slot = issue % a.length;
        arrivals.update(a[slot], b[slot], y);
        window?.resolve(issue / 4, a[slot], b[slot], y);
      }
      labels++;
    }
    const eligible = t % 4 === 0;
    const p = base?.issue(t, data[t].features, eligible), q = pair?.issue(t, data[t].features, eligible);
    if (arm < 2) {
      forecasts[t] = arm === 0 ? p : q;
    } else {
      const w = window ? Math.min(arrivals.weight(), window.weight()) : arrivals.weight();
      forecasts[t] = p + w * (q - p);
      weightSum += w;
      active += Number(w > 0);
      if (eligible) {
        const slot = t % a.length;
        a[slot] = p;
        b[slot] = q;
        window?.issue(t / 4, p, q);
      }
    }
  }
  return { forecasts, labels, active, meanWeight: weightSum / data.length,
    bytes: (base?.stateBytes ?? 0) + (pair?.stateBytes ?? 0) +
      (arrivals?.bytes ?? 0) + (window?.bytes ?? 0) + (a?.byteLength ?? 0) + (b?.byteLength ?? 0) };
}
