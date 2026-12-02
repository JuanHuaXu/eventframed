import assert from "node:assert/strict";
import test from "node:test";
import { schedules } from "../goal4-parity-audit-factorial-v1/run.mjs";
import { input, names } from "./run.mjs";
import { parity, replay } from "./scout.mjs";

test("six-bit parity matches an independent count", () => {
  for (let i = 0; i < 64; i++) assert.equal(parity(i), i.toString(2).replaceAll("0", "").length % 2);
});

test("no evidence leaves the base intact in every challenger", () => {
  const { data } = input(7013, "persistent", "main-triple");
  const none = data.map(() => []);
  const base = replay(data, none, "pair");
  for (const arm of ["scout", "dense"]) {
    const out = replay(data, none, arm);
    assert.deepEqual(out.forecasts, base.forecasts);
    assert.equal(out.labels, 0);
    assert.equal(out.ticks, 0);
  }
});

test("unreleased and unissued labels do not affect forecasts", () => {
  const { data } = input(10583, "persistent", "main-triple");
  const q = schedules(data, 10583, true).routes[0];
  const end = 318;
  const seen = new Set(q.slice(0, end).flat());
  const changed = data.map((r, i) => seen.has(i) ? r : { ...r, y: 1 - r.y });
  for (const arm of names) {
    assert.deepEqual(replay(data, q, arm, end), replay(changed, q, arm, end));
    const out = replay(data, q, arm);
    assert.equal(out.labels, q.flat().length);
    assert(out.forecasts.every(p => p >= 0 && p <= 1));
  }
});

test("a stale or duplicate outcome is refused", () => {
  const data = input(997, "independent", "noise").data;
  const q = data.map(() => []);
  q[2] = [0, 0];
  assert.throws(() => replay(data, q, "scout"));
  q[2] = [];
  q[33] = [0];
  assert.throws(() => replay(data, q, "scout"));
});
