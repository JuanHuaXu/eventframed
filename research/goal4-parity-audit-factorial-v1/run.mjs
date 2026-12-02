import { generate, worlds } from '../goal4-parity-share-v1/run.mjs';
import { transfer } from '../goal4-parity-reversal-v1/run.mjs';
import { measuring } from '../goal4-parity-missing-v1/run.mjs';

export const names = ['full', 'thin', 'fast', 'cover', 'both'];
export const samples = 160;
export const seedAt = i => (0x155bd77c + Math.imul(i, 0x9e3779b9)) >>> 0;

function randomFrom(state) {
  state = state >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
}

export function plan(seed, n) {
  const assign = randomFrom(Math.imul(seed ^ 0x70611fcc, 0x45d9f3b));
  const mask = new Uint8Array(n);
  for (let t = 0; t < n; t += 32) {
    const paid = Math.floor(assign() * 8), other = Math.floor(assign() * 7);
    const skipped = other + Number(other >= paid);
    mask[t + 4 * paid] = 1;
    mask[t + 4 * skipped] = 2;
  }
  return mask;
}

export function schedules(data, seed, selective) {
  const draw = randomFrom(seed ^ 0x8d63bc43);
  const mask = plan(seed, data.length);
  const routes = names.map(() => Array.from({ length: data.length }, () => []));
  const attempts = names.map(() => [0, 0, 0]); // passive, enhanced, skipped
  for (let t = 0; t < data.length; t += 4) {
    const coin = draw(), timing = draw(), y = data[t].y;
    const keeps = coin < (selective ? (y ? .90 : .55) : .80);
    const lag = selective ? (y ? 1 + Math.floor(timing * 12) : 12 + Math.floor(timing * 21)) :
      1 + Math.floor(timing * 32);
    for (let r = 0; r < names.length; r++) {
      const skip = r > 0 && mask[t] === 2;
      const enhance = r > 1 && mask[t] === 1;
      attempts[r][skip ? 2 : enhance ? 1 : 0]++;
      if (skip) continue;
      const fixed = enhance && (r === 2 || r === 4);
      const guaranteed = enhance && (r === 3 || r === 4);
      const due = t + (fixed ? 4 : lag);
      if ((keeps || guaranteed) && due < data.length) routes[r][due].push(t);
    }
  }
  return { routes, attempts };
}

export function run(generator, world, selective, i) {
  const seed = seedAt(i);
  const { data, change } = generator === 'original' ? { data: generate(seed, world), change: 256 } : transfer(seed, world);
  const { routes, attempts } = schedules(data, seed, selective);
  const results = names.map(() => []);
  for (let j = 0; j < names.length * 3; j++) {
    const k = (i + j) % (names.length * 3), route = Math.floor(k / 3), arm = k % 3;
    results[route][arm] = measuring(data, routes[route], change, arm);
  }
  return { generator, world, selective, i, seed, change, attempts, results };
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  for (const g of ['original', 'transfer']) for (const w of worlds) for (const s of [false, true])
    for (let i = 0; i < samples; i++) console.log(JSON.stringify(run(g, w, s, i)));
}
