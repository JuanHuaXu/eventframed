import assert from 'node:assert/strict';
import { generate, trace, worlds } from '../goal4-parity-share-v1/run.mjs';
import { traceGuard } from './model.mjs';

export function transfer(seed, world) {
  let state = seed >>> 0 || 1;
  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  }
  const change = 216 + Math.floor(random() * 81);
  const offset = Math.floor(random() * 6);
  let context = 0;
  const data = Array.from({ length: 512 }, (_, t) => {
    if (random() < .18) context ^= 1;
    let features = 0;
    for (let j = 0; j < 6; j++) {
      if (random() < (context ? .63 : .36) + (j % 2 ? .06 : -.06)) features |= 1 << j;
    }
    const bit = i => (features >>> ((i + offset) % 6)) & 1;
    const main = bit(0), xor = bit(1) ^ bit(2);
    const pre = t < change;
    const signal = world === 'main-xor' ? pre ? main : xor :
      world === 'xor-main' ? pre ? xor : main :
      world === 'stable-main' ? main :
      world === 'weak-xor' ? xor :
      world === 'main-three' ? pre ? main : xor ^ bit(3) : 0;
    const strength = world === 'weak-xor' ? .05 : world === 'noise' ? 0 : pre ? .29 : .24;
    const center = world === 'noise' ? .5 : pre ? .47 : .54;
    return { features, y: Number(random() < center + (2 * signal - 1) * strength) };
  });
  return { change, data };
}

function loss(data, issued, start, stop) {
  let sum = 0;
  for (let i = start; i < stop; i++) sum += (data[i].y - issued[i]) ** 2;
  return sum / (stop - start);
}

export function measure(data, change, arm, delay) {
  const start = performance.now();
  const r = arm < 2 ? trace(data, arm === 1, delay) : traceGuard(data, delay, arm === 3);
  const elapsedMs = performance.now() - start;
  return { labels: r.labels, bytes: r.stateBytes, elapsedMs, pairWeight: r.pairWeight,
    early: loss(data, r.issued, change, change + 96),
    late: loss(data, r.issued, change + 96, 512) };
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  for (const generator of ['original', 'transfer']) for (const world of worlds) for (const delay of [8, 32]) {
    for (let i = 0; i < 192; i++) {
      const seed = (0x61c0a64b + Math.imul(i, 0x9e3779b9)) >>> 0;
      const { data, change } = generator === 'original' ? { data: generate(seed, world), change: 256 } : transfer(seed, world);
      const arms = [];
      for (let j = 0; j < 4; j++) {
        const arm = (i + j) % 4;
        arms[arm] = measure(data, change, arm, delay);
      }
      assert(arms.every(a => a.labels === (512 - delay) / 4));
      console.log(JSON.stringify({ generator, world, delay, seed, change, arms }));
    }
  }
}
