import assert from "node:assert/strict";
import { schedules } from "../goal4-parity-audit-factorial-v1/run.mjs";
import { parity, replay } from "./scout.mjs";

export const names = ["pair", "scout", "dense"];
const kinds = ["independent", "persistent"];
const worlds = ["main-triple", "triple-main", "main-pair", "stable-main", "noise"];

export function input(seed, kind, world) {
  let state = seed | 0 || 1;
  const u = () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
  const shift = Math.floor(u() * 6);
  const permute = x => ((x << shift) | (x >>> (6 - shift))) & 63;
  const change = 192 + Math.floor(u() * 65);
  const bits = new Uint8Array(6);
  const data = Array.from({ length: 512 }, (_, t) => {
    const shared = Number(u() < .5);
    let x = 0;
    for (let b = 0; b < bits.length; b++) {
      if (kind === "independent" || !t || u() < .35) bits[b] = b === 5 && kind === "persistent" && u() < .7 ?
        bits[0] : b === 4 && kind === "persistent" && u() < .5 ? shared : Number(u() < .5);
      x |= bits[b] << b;
    }
    const main = parity(x & 1), pair = parity(x & 6), triple = parity(x & 14);
    const p = world === "noise" ? .5 : .16 + .68 * (
      world === "main-triple" && t >= change || world === "triple-main" && t < change ? triple :
        world === "main-pair" && t >= change ? pair : main);
    return { features: permute(x), y: Number(u() < p) };
  });
  return { change, data };
}

function evaluate(run, data, change) {
  let early = 0, late = 0;
  for (let t = change; t < data.length; t++) {
    const loss = (data[t].y - run.forecasts[t]) ** 2;
    if (t < change + 96) early += loss;
    else late += loss;
  }
  return { early: early / 96, late: late / (data.length - change - 96) };
}
const median = xs => xs.toSorted((a, b) => a - b)[(xs.length - 1) >>> 1];

if (import.meta.main) {
  for (let i = 0; i < 64; i++) {
    const seed = Math.imul(i + 687231, 0x45d9f3b) >>> 0;
    const { data } = input(seed, kinds[i % 2], worlds[i % worlds.length]);
    const schedule = schedules(data, seed, Boolean(i % 3)).routes[0];
    for (const arm of names) replay(data, schedule, arm);
  }
  const cells = [];
  for (const [ki, kind] of kinds.entries()) for (const [wi, world] of worlds.entries()) {
    for (const selective of [false, true]) {
      const n = 128;
      const rows = [];
      for (let i = 0; i < n; i++) {
        const seed = Math.imul(65402311 + i + 1009 * (2 * (ki * worlds.length + wi) + Number(selective)), 0x9e3779b9) >>> 0;
        const { data, change } = input(seed, kind, world);
        const schedule = schedules(data, seed, selective).routes[0];
        const arms = {};
        for (let j = 0; j < names.length; j++) {
          const arm = names[(i + j) % names.length];
          const t = process.hrtime.bigint();
          const r = replay(data, schedule, arm);
          const ns = Number(process.hrtime.bigint() - t);
          arms[arm] = { ...evaluate(r, data, change), ns, labels: r.labels, bytes: r.bytes, ticks: r.ticks };
        }
        assert(names.every(name => arms[name].labels === arms.pair.labels));
        rows.push({ seed, arms });
      }
      const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
      const summary = Object.fromEntries(names.map(arm => [arm, {
        early: mean(rows.map(r => r.arms[arm].early)),
        late: mean(rows.map(r => r.arms[arm].late)),
        ticks: mean(rows.map(r => r.arms[arm].ticks)),
        timeRatio: median(rows.map(r => r.arms[arm].ns / r.arms.pair.ns)),
        bytes: Math.max(...rows.map(r => r.arms[arm].bytes)),
      }]));
      cells.push({ kind, world, selective, n, summary, rows });
    }
  }
  const fore = cells.filter(r => r.world === "main-triple");
  const other = cells.filter(r => r.world !== "main-triple");
  const gates = {
    forward: fore.every(({ summary: s }) => s.pair.early - s.scout.early >= .003 && s.pair.late - s.scout.late >= .005),
    harm: other.every(({ summary: s }) => s.scout.early - s.pair.early <= .005 && s.scout.late - s.pair.late <= .005),
    cost: cells.every(({ summary: s }) => s.scout.timeRatio <= 4 && s.scout.bytes <= 16384),
  };
  console.log(JSON.stringify({ gates, pass: Object.values(gates).every(Boolean), cells }, null, 2));
}
