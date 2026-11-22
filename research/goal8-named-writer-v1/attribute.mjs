import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
const named = ['graph-read', 'snapshot-read', 'journal-read', 'search-event'];
const empty = () => ({
  waits: 0, waitMs: 0, preReceiptMs: 0, postReceiptMs: 0,
  captureWithoutReceiptMs: 0, deleteMs: 0, matchedWaits: 0, maxWaitMs: 0,
});

export function attribute(run) {
  const trace = run.burstTrace;
  assert.equal(trace.enabled, true);
  assert(Number.isSafeInteger(trace.reportedDrops) && trace.reportedDrops >= 0);
  const writers = trace.writers.slice().sort((a, b) => a[1] - b[1]);
  let previous = -Infinity;
  for (const [kind, a, b, event, tx, publication, receipt] of writers) {
    assert(['capture-write', 'delete-write'].includes(kind));
    assert([a, b, event, tx, publication].every(Number.isFinite));
    assert(a >= previous && b >= a);
    assert(receipt === null || (kind === 'capture-write' && receipt >= a && receipt <= b));
    previous = b;
  }
  const bySite = Object.fromEntries(named.map(key => [key, { offCheckpoint: empty(), checkpoint: empty() }]));
  const checkpoints = run.checkpoints.filter(c => c.relativeStartMs >= 0);
  for (const [site, a, b, c] of trace.locks) {
    assert(named.includes(site), 'unrecognized reader site');
    assert([a, b, c].every(Number.isFinite) && a <= b && b <= c);
    if (b - a < 10 - 1e-6 || a < 0) continue;
    const checkpoint = checkpoints.some(cp =>
      overlap(a, b, cp.relativeStartMs, cp.relativeStartMs + cp.elapsedUs / 1000) > 0);
    const tally = bySite[site][checkpoint ? 'checkpoint' : 'offCheckpoint'];
    tally.waits++;
    tally.waitMs += b - a;
    tally.maxWaitMs = Math.max(tally.maxWaitMs, b - a);
    // The event mutex is distinct. An outer writer hold does not prove event ownership.
    if (site === 'search-event') continue;
    let matched = 0;
    for (const [kind, start, end, , , , receipt] of writers) {
      if (end <= a) continue;
      if (start >= b) break;
      const duration = overlap(a, b, start, end);
      matched += duration;
      if (kind === 'delete-write') tally.deleteMs += duration;
      else if (receipt === null) tally.captureWithoutReceiptMs += duration;
      else {
        tally.preReceiptMs += overlap(a, b, start, receipt);
        tally.postReceiptMs += overlap(a, b, receipt, end);
      }
    }
    if (matched > 0) tally.matchedWaits++;
    assert(matched <= b - a + 1e-6);
  }
  return { writers: writers.length, reportedDrops: trace.reportedDrops, bySite };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  assert.equal(process.argv.length, 3, 'pass the compressed probe-on trace');
  console.log(JSON.stringify(attribute(JSON.parse(gunzipSync(readFileSync(process.argv[2])))), null, 2));
}
