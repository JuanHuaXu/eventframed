import assert from 'node:assert/strict';
import { generate, worlds } from '../goal4-parity-share-v1/run.mjs';
import { transfer } from '../goal4-parity-reversal-v1/run.mjs';
import { simulate } from './guard.mjs';

export function feedback(data, seed, selective) {
  let s = (seed ^ 0x8d63bc43) >>> 0 || 1;
  function random() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2 ** 32;
  }
  const schedule = Array.from({ length: data.length }, () => []);
  for (let t = 0; t < data.length; t += 4) {
    const y = data[t].y;
    const coin = random(), timing = random();
    const keep = selective ? y ? .90 : .55 : .80;
    const lag = selective ? y ? 1 + Math.floor(timing * 12) : 12 + Math.floor(timing * 21) :
      1 + Math.floor(timing * 32);
    if (coin < keep && t + lag < data.length) schedule[t + lag].push(t);
  }
  return schedule;
}

export function measuring(data, schedule, change, arm) {
  const start = performance.now();
  const result = simulate(data, schedule, arm);
  const elapsedMs = performance.now() - start;
  const brier = (a, b) => {
    let sum = 0;
    for (let t = a; t < b; t++) sum += (data[t].y - result.forecasts[t]) ** 2;
    return sum / (b - a);
  };
  return { labels: result.labels, bytes: result.bytes, active: result.active,
    meanWeight: result.meanWeight, elapsedMs, early: brier(change, change + 96),
    late: brier(change + 96, data.length) };
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  for (const generator of ['original', 'transfer']) for (const world of worlds) for (const selective of [false, true]) {
    for (let i = 0; i < 160; i++) {
      const seed = (0x0bb79a65 + Math.imul(i, 0x9e3779b9)) >>> 0;
      const { data, change } = generator === 'original' ? { data: generate(seed, world), change: 256 } : transfer(seed, world);
      const schedule = feedback(data, seed, selective);
      const arms = [];
      for (let j = 0; j < 4; j++) {
        const arm = (i + j) % 4;
        arms[arm] = measuring(data, schedule, change, arm);
      }
      assert(arms.every(a => a.labels === arms[0].labels));
      console.log(JSON.stringify({ generator, world, selective, seed, change, arms }));
    }
  }
}
