import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const dir = process.argv[2] ?? fileURLToPath(new URL('.', import.meta.url));
const cases = ['other-future', 'same-future', 'at-cutoff', 'before-cutoff', 'delete'];
const controls = readFileSync(join(dir, 'controls.txt'), 'utf8');
for (const backend of ['memory', 'embedded']) {
  for (const mutation of cases) {
    for (const phase of ['before', 'after-read']) {
      assert.ok(controls.includes('--- PASS: TestResearchAuditCutoff/' + backend + '/' + mutation + '/' + phase + ' ('), 'missing directed control');
    }
  }
  for (const mutation of ['older-anchor', 'same-version-mismatch']) {
    assert.ok(controls.includes('--- PASS: TestResearchAuditCutoff/' + backend + '/' + mutation + '/before ('), 'missing fail-closed control');
  }
}
assert.match(controls, /^PASS$/m);
let raw;
try {
  raw = readFileSync(join(dir, 'contract.txt'), 'utf8');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  raw = gunzipSync(readFileSync(join(dir, 'contract.txt.gz'))).toString();
}
assert.match(raw, /--- PASS: TestResearchDaemonContract \(/);
const tag = 'DAEMON_WAVE ';
const rows = raw.split('\n').filter(line => line.startsWith(tag)).map(line => JSON.parse(line.slice(tag.length)));
assert.equal(rows.length, 4);
const layout = [240, 600, 72, 10];
const names = ['capture', 'recall', 'audit', 'rotate'];
const budgets = [100e6, 100e6, 20e6, 100e6];
const pct = (xs, q) => xs.length ? xs.slice().sort((a, b) => a - b)[Math.ceil(q * xs.length) - 1] : null;
const nn = n => Number.isSafeInteger(n) && n >= 0;
const summaries = {};

for (const [idx, row] of rows.entries()) {
  const side = idx === 0 || idx === 3 ? 'fast-control' : 'fast-cutoff';
  const seed = idx < 2 ? 208593690 : 1469792172;
  assert.equal(row.Seed, seed);
  assert.equal(row.Policy, side);
  assert.equal(row.CadenceMS, 50);
  assert.equal(row.Profile, false);
  assert.equal(row.AfterIdle.enabled, false);
  assert.equal(row.Replayed, 960);
  assert.equal(row.Archives, 0);
  assert.ok(nn(row.ReadyNS) && nn(row.FreshNS) && row.ReadyNS <= row.FreshNS);
  assert.equal(row.Offers.length, layout.reduce((a,b) => a+b) * 4);
  const serving = {};
  for (const [op, name] of names.entries()) {
    const offers = row.Offers.filter(o => o.Op === name);
    const count = layout[op];
    assert.equal(offers.length, count * 4);
    let observed = 0;
    for (const [i, o] of offers.entries()) {
      const block = Math.floor(i / count), j = i % count, burst = block % 2 === 1;
      const ms = name === 'audit' ? Math.floor(j / 3) * 250 + 3 :
        name === 'capture' ? (burst ? Math.floor(j / 4) * 100 + j % 4 * 2 : j * 25) :
        name === 'recall' ? (burst ? Math.floor(j / 10) * 100 + j % 10 * 2 : j * 10) + 1 :
        j * 500 + 495;
      assert.equal(o.Offer, (block * 6000 + ms) * 1e6, 'retimed offer');
      assert.ok(o.Error === '' && nn(o.Start - o.Offer) && nn(o.Done - o.Start));
      if (o.Code === 200) {
        observed++;
        if (name === 'audit' || name === 'recall') assert.ok(o.Journal && o.Probe === null);
      }
    }
    const times = offers.map(o => o.Done - o.Offer);
    serving[name] = { observed, missed: offers.filter((o,i) => o.Code !== 200 || times[i] > budgets[op]).length, p99NS: pct(times,.99) };
  }
  assert.equal(serving.capture.observed, row.Replayed);
  assert.equal(row.LiveJournals, serving.audit.observed + serving.recall.observed + 2, 'journal recovery count');
  const q = row.Background;
  assert.ok(q.enabled && nn(q.LabTicks) && q.LabTicks > 0 && q.LabBusyTicks <= q.LabTicks);
  const dispatch = q.LabDispatchAgeNS ?? [], complete = q.LabCompleteAgeNS ?? [];
  assert.ok([...dispatch,...complete].every(nn));
  assert.equal(complete.length,q.completed_total);
  assert.equal(dispatch.length, q.completed_total + q.failed_total + q.stale_total + q.running);
  assert.ok(dispatch.length <= q.LabTicks - q.LabBusyTicks);
  assert.ok(q.enqueued_total - dispatch.length - q.queue_depth <= 1 && q.enqueued_total >= dispatch.length + q.queue_depth);
  const nominated = q.enqueued_total + q.dropped_total + q.deduplicated_total;
  assert.equal(nominated, serving.audit.observed + serving.recall.observed + 1, 'nominations not fully accounted');
  (summaries[seed] ??= {})[side] = {
    serving, replays:row.Replayed, journals:row.LiveJournals, readyNS:row.ReadyNS, freshNS:row.FreshNS,
    worker: { nominated, enqueued:q.enqueued_total, dropped:q.dropped_total, deduplicated:q.deduplicated_total,
      completed:q.completed_total, stale:q.stale_total, failed:q.failed_total, backlog:q.queue_depth, ticks:q.LabTicks,
      busy:q.LabBusyTicks, dispatched:dispatch.length, dispatchP95NS:pct(dispatch,.95), completionP95NS:pct(complete,.95),
      timely:complete.filter(age=>age<=1e9).length }
  };
}

const gates = Object.fromEntries(Object.entries(summaries).map(([seed, arms]) => {
  const c = arms['fast-control'], a = arms['fast-cutoff'];
  const moreTimely = a.worker.timely > c.worker.timely;
  const noAuditErrors = a.worker.failed === 0;
  const serving = Object.fromEntries(names.slice(0,3).map(k => [
    k, a.serving[k].missed <= c.serving[k].missed && a.serving[k].p99NS <= 1.05*c.serving[k].p99NS,
  ]));
  return [seed, {moreTimely, noAuditErrors, serving, component:moreTimely && noAuditErrors && Object.values(serving).every(Boolean),
    absolute:a.freshNS <= 1e8 && names.slice(0,3).every(k => a.serving[k].missed === 0)}];
}));
console.log(JSON.stringify({summaries, gates}, null, 2));
