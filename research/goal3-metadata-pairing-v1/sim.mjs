import assert from "node:assert/strict";

export const worlds = ["stationary", "common", "early", "late", "bias"];
const lambdas = [.2, .4, .6, .8];
const horizon = 256;
export const epsilon = .03;
export const factor = (d, sign, lam) => 1 + lam * (sign * d - epsilon);

function rng(seed) {
  let x = seed | 0 || 1;
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return (x >>> 0) / 2 ** 32;
  };
}

export function generate(seed, world, cueReliability, noise) {
  const u = rng(seed);
  const change = world === "late" ? 112 : 48;
  const ticks = [];
  for (let t = 0; t < horizon; t++) {
    const base = world === "common" && t >= change ? .62 : .34;
    const a = base + (["early", "late"].includes(world) && t >= change ? .25 : 0);
    const score = [Number(u() < a), Number(u() < base)];
    if (t % 2) {
      ticks.push({ score });
      continue;
    }
    const matched = Number(u() < .5);
    const cue = u() < cueReliability ? matched : 1 - matched;
    const random = Number(u() < .5);
    const options = [0, 1].map((index) => {
      const shared = index === matched && u() < .95;
      const d = u(), b = u();
      const flip = u(), separateFlip = u();
      const first = Number(d < a) ^ Number(flip < noise);
      const second = Number((shared ? d : b) < base) ^ Number((shared ? flip : separateFlip) < noise);
      const biased = world === "bias" && index === matched && t >= change && u() < .2 ? 1 : first;
      return { a: biased, b: second, arrives: t + 2 + Math.floor(9 * u()) };
    });
    ticks.push({ score, cue, random, matched, options });
  }
  return { change, ticks };
}

export function replay({ ticks, change }, policy, stop = ticks.length) {
  assert(["cue", "random"].includes(policy));
  const pending = [];
  let head = 0, issued = 0, used = 0, selectedMatched = 0, maxQueue = 0, split = -1;
  let sums = [1, 1], n = 2, postLoss = 0, preLoss = 0, maxWealth = 1;
  const wealth = new Float64Array(8).fill(1);
  const predictions = [];
  for (let t = 0; t < stop; t++) {
    // Do not consume a later arrival while an earlier nominated pair is pending.
    while (head < pending.length && pending[head].arrives <= t) {
      const r = pending[head++];
      const d = r.a - r.b;
      sums[0] += r.a;
      sums[1] += r.b;
      n++;
      used++;
      for (let i = 0; i < wealth.length; i++) wealth[i] *= factor(d, i < 4 ? 1 : -1, lambdas[i % 4]);
      const mean = wealth.reduce((a, b) => a + b, 0) / wealth.length;
      maxWealth = Math.max(maxWealth, mean);
      if (split < 0 && mean >= 100) split = t;
    }
    const row = ticks[t];
    const p = split >= 0 ? sums.map(x => x / n) : Array(2).fill((sums[0] + sums[1]) / (2 * n));
    const loss = ((p[0] - row.score[0]) ** 2 + (p[1] - row.score[1]) ** 2) / 2;
    if (t >= change) postLoss += loss;
    else preLoss += loss;
    predictions.push(p);
    if (!row.options) continue;
    const selected = row[policy];
    // In a real implementation only this purchased option would exist.
    assert(row.options[selected].arrives > t);
    pending.push(row.options[selected]);
    issued++;
    selectedMatched += Number(selected === row.matched);
    maxQueue = Math.max(maxQueue, pending.length - head);
  }
  // Receive any receipts that arrive after the last scored forecast without
  // granting retroactive split authority or changing the scored window.
  return { split, issued, used, selectedMatched, maxQueue, maxWealth, predictions,
    post: postLoss / Math.max(1, stop - change), pre: preLoss / Math.min(stop, change) };
}
