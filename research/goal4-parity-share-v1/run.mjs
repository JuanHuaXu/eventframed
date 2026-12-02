import assert from 'node:assert/strict';
import { learner } from './model.mjs';

export const worlds = ['main-xor', 'xor-main', 'stable-main', 'weak-xor', 'noise', 'main-three'];
export function generate(seed, world) {
  let x = seed >>> 0;
  const random = () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
  const perm = [0, 1, 2, 3, 4, 5];
  for (let i = 5; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  return Array.from({ length: 512 }, (_, t) => {
    const features = Math.floor(random() * 64);
    const b = i => (features >>> perm[i]) & 1;
    const xor = b(1) ^ b(2), main = b(0);
    let signal;
    switch (world) {
      case 'main-xor': signal = t < 256 ? main : xor; break;
      case 'xor-main': signal = t < 256 ? xor : main; break;
      case 'stable-main': signal = main; break;
      case 'weak-xor': signal = xor; break;
      case 'noise': signal = 0; break;
      case 'main-three': signal = t < 256 ? main : xor ^ b(3); break;
      default: throw new Error('unknown world');
    }
    const amp = world === 'weak-xor' ? .05 : world === 'noise' ? 0 : .32;
    return { features, y: Number(random() < .5 + (2 * signal - 1) * amp) };
  });
}

export function trace(data, interactions, delay) {
  const engine = learner(interactions, delay);
  const issued = new Float64Array(data.length);
  for (let t = 0; t < data.length; t++) {
    const previous = t - delay;
    if (previous >= 0 && previous % 4 === 0) engine.release(t, previous, data[previous].y);
    // The learner only receives observable features and the fixed eligibility bit.
    issued[t] = engine.issue(t, data[t].features, t % 4 === 0);
  }
  return { issued, labels: engine.released, stateBytes: engine.stateBytes };
}

function score(p, data, start, end) {
  let sum = 0;
  for (let i = start; i < end; i++) sum += (p[i] - data[i].y) ** 2;
  return sum / (end - start);
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  for (const w of worlds) for (const delay of [8, 32]) {
    for (let i = 0; i < 192; i++) {
      const seed = (0x59a34e1d + Math.imul(i, 0x9e3779b9)) >>> 0;
      const data = generate(seed, w);
      const results = [];
      for (const arm of i % 2 ? [1, 0] : [0, 1]) {
        const start = performance.now();
        const r = trace(data, arm === 1, delay);
        const elapsedMs = performance.now() - start;
        results[arm] = { labels: r.labels, bytes: r.stateBytes, elapsedMs,
          early: score(r.issued, data, 256, 352), late: score(r.issued, data, 352, 512) };
      }
      assert.equal(results[0].labels, results[1].labels);
      console.log(JSON.stringify({ w, delay, seed, results }));
    }
  }
}
