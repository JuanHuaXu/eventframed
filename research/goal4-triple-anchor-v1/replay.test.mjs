import assert from "node:assert/strict";
import test from "node:test";
import { schedules } from "../goal4-parity-audit-factorial-v1/run.mjs";
import { input } from "../goal4-triple-scout-v1/run.mjs";
import { replay as original } from "../goal4-triple-scout-v1/scout.mjs";
import { replay } from "./replay.mjs";

test("pair, scout, and dense controls retain exact prior forecasts", () => {
  const data = input(137, "persistent", "triple-main").data;
  const due = schedules(data, 137, true).routes[0];
  for (const arm of ["pair", "scout", "dense"]) assert.deepEqual(replay(data, due, arm), original(data, due, arm));
});

test("anchor and veto have identical shadow predictions, and bounded served movement", () => {
  const data = input(4183, "persistent", "triple-main").data;
  const due = schedules(data, 4183, true).routes[0];
  const a = replay(data, due, "anchor", data.length, true);
  const b = replay(data, due, "guard", data.length, true);
  const base = replay(data, due, "pair");
  assert.deepEqual(a.traceProposals, b.traceProposals);
  assert.equal(a.proposalTicks, b.proposalTicks);
  assert(b.vetoes > 0 && a.proposalTicks > 0);
  for (let t = 0; t < data.length; t++) {
    assert(Math.abs(a.forecasts[t] - base.forecasts[t]) <= .12 + 1e-12);
    assert(b.forecasts[t] === a.forecasts[t] || b.forecasts[t] === base.forecasts[t]);
  }
});

test("releasing only past labels, including when the guard vetoes", () => {
  const data = input(701, "independent", "main-triple").data;
  const due = schedules(data, 701, true).routes[0];
  const end = 401;
  const issued = new Set(due.slice(0, end).flat());
  const changed = data.map((r, i) => issued.has(i) ? r : { ...r, y: 1 - r.y });
  for (const arm of ["anchor", "guard"]) {
    const a = replay(data, due, arm, end, true);
    assert.deepEqual(a, replay(changed, due, arm, end, true));
    assert.equal(a.labels, issued.size);
    const empty = due.map(() => []);
    assert.deepEqual(replay(data, empty, arm).forecasts, replay(data, empty, "pair").forecasts);
  }
});
