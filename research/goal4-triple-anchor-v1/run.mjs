import assert from "node:assert/strict";
import { schedules } from "../goal4-parity-audit-factorial-v1/run.mjs";
import { input } from "../goal4-triple-scout-v1/run.mjs";
import { replay } from "./replay.mjs";

export const names = ["pair", "scout", "dense", "anchor", "guard"];
const kinds = ["independent", "persistent"];
const worlds = ["main-triple", "triple-main", "main-pair", "stable-main", "noise"];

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
    const seed = Math.imul(i + 9835721, 0x45d9f3b) >>> 0;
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
        const seed = Math.imul(85593193 + i + 1009 * (2 * (ki * worlds.length + wi) + Number(selective)), 0x9e3779b9) >>> 0;
        const { data, change } = input(seed, kind, world);
        const schedule = schedules(data, seed, selective).routes[0];
        const arms = {};
        for (let j = 0; j < names.length; j++) {
          const arm = names[(i + j) % names.length];
          const t = process.hrtime.bigint();
          const r = replay(data, schedule, arm);
          const ns = Number(process.hrtime.bigint() - t);
          arms[arm] = { ...evaluate(r, data, change), ns, labels: r.labels, bytes: r.bytes, ticks: r.ticks, vetoes: r.vetoes ?? 0, proposalTicks: r.proposalTicks ?? 0 };
        }
        assert(names.every(name => arms[name].labels === arms.pair.labels));
        assert.equal(arms.anchor.proposalTicks, arms.guard.proposalTicks);
        rows.push({ seed, arms });
      }
      const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
      const summary = Object.fromEntries(names.map(arm => [arm, {
        early: mean(rows.map(r => r.arms[arm].early)),
        late: mean(rows.map(r => r.arms[arm].late)),
        ticks: mean(rows.map(r => r.arms[arm].ticks)),
        vetoes: mean(rows.map(r => r.arms[arm].vetoes)),
        timeRatio: median(rows.map(r => r.arms[arm].ns / r.arms.pair.ns)),
        bytes: Math.max(...rows.map(r => r.arms[arm].bytes)),
      }]));
      cells.push({ kind, world, selective, n, summary, rows });
    }
  }
  const fore = cells.filter(r => r.world === "main-triple");
  const other = cells.filter(r => r.world !== "main-triple");
  const evaluations = Object.fromEntries(["anchor", "guard"].map(arm => {
    const gates = {
      forward: fore.every(({ summary: s }) => s.pair.early - s[arm].early >= .003 && s.pair.late - s[arm].late >= .005),
      retention: fore.every(({ summary: s }) => s.pair.late - s[arm].late >= .5 * (s.pair.late - s.scout.late)),
      harm: other.every(({ summary: s }) => s[arm].early - s.pair.early <= .005 && s[arm].late - s.pair.late <= .005),
      cost: cells.every(({ summary: s }) => s[arm].timeRatio <= 4 && s[arm].bytes <= 16384),
    };
    return [arm, { ...gates, pass: Object.values(gates).every(Boolean) }];
  }));
  console.log(JSON.stringify({ evaluations, cells }, null, 2));
}
