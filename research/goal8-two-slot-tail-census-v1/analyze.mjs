import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const sha = '072a44d8e92ef4f9c71c5d8786787b75211ffaa9f9b3599f2366484b56d7074a';
const routes = ['recall', 'capture', 'delete'];
const phases = ['primaryEventWait', 'primaryWriteWait', 'journalAdmissionWait'];
const deadlineMs = 100;

function measured(ms) {
  assert(Number.isFinite(ms) && ms >= 0, 'missing or invalid timing');
  return ms;
}

function summarize(rows) {
  return {
    count: rows.length,
    handlerOver100: rows.filter(r => r.handlerMs > deadlineMs).length,
    lateRangeMs: rows.length ? [
      Math.min(...rows.map(r => r.ms)), Math.max(...rows.map(r => r.ms))
    ] : null,
    remainderAtMost100: Object.fromEntries(phases.map(key => [
      key, rows.filter(r => r.ms - r.storeMs[key] <= deadlineMs).length
    ])),
    phaseRangeMs: Object.fromEntries(phases.map(key => [
      key, rows.length ? [
        Math.min(...rows.map(r => r.storeMs[key])),
        Math.max(...rows.map(r => r.storeMs[key])),
      ] : null
    ])),
  };
}

export function splitTails(run) {
  assert.equal(run.daemonSha256, sha);
  assert.equal(run.timingMode, 'phases-server-journal-bg-queue8-wake');
  assert.equal(run.journalPartitions, 1);
  assert.equal(run.auditIntervalMs, 25);
  assert(['on', 'off'].includes(run.auditArm));
  const windows = run.windows;
  let offers = 0;
  let previousEnd = 0;
  for (const w of windows) {
    assert.equal(w.slotStart, offers);
    assert(Number.isSafeInteger(w.offerCount) && w.offerCount > 0);
    assert([60, 120, 180].includes(w.rate));
    assert(measured(w.wallStartMs) >= previousEnd - 1e-6);
    offers += w.offerCount;
    previousEnd = w.wallStartMs + w.offerCount * 1000 / w.rate;
  }
  assert.equal(offers, 21600);
  assert.equal(routes.reduce((n, route) => n + run[route].offered, 0), offers);
  const checkpoints = run.checkpoints.filter(c => {
    assert(Number.isFinite(c.relativeStartMs));
    measured(c.elapsedUs);
    return c.relativeStartMs >= 0;
  });
  const seen = new Set();
  const rows = routes.flatMap(route => {
    const tails = run.phases[route].tails;
    assert.equal(tails.length, run[route].above100ms);
    return tails.map(t => {
      assert(Number.isSafeInteger(t.slot) && !seen.has(t.slot));
      seen.add(t.slot);
      assert(measured(t.ms) > deadlineMs);
      measured(t.handlerMs);
      for (const key of phases) assert(measured(t.storeMs[key]) <= t.handlerMs);
      const w = windows.find(w => t.slot >= w.slotStart && t.slot < w.slotStart + w.offerCount);
      assert(w, 'unknown offer slot');
      const start = w.wallStartMs + (t.slot - w.slotStart) * 1000 / w.rate;
      const checkpoint = checkpoints.some(c =>
        start <= c.relativeStartMs + c.elapsedUs / 1000 && start + t.ms >= c.relativeStartMs);
      return { ...t, route, rate: w.rate, checkpoint };
    });
  });
  return {
    auditArm: run.auditArm,
    checkpoint: summarize(rows.filter(r => r.checkpoint)),
    offCheckpoint: summarize(rows.filter(r => !r.checkpoint)),
    byRoute: Object.fromEntries(routes.map(route => {
      const group = rows.filter(r => r.route === route);
      return [route, {
        checkpoint: summarize(group.filter(r => r.checkpoint)),
        offCheckpoint: summarize(group.filter(r => !r.checkpoint)),
      }];
    })),
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  assert(process.argv.length > 2, 'pass one or more compressed traces');
  const report = process.argv.slice(2).map(path => ({
    path, ...splitTails(JSON.parse(gunzipSync(readFileSync(path)))),
  }));
  console.log(JSON.stringify(report, null, 2));
}
