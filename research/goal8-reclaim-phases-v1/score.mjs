import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const phases = ['lockWait','manifest','sealedDigest','appendDigest','nativeDelete','postDelete','marker'];
const nativePhases = ['agency','collectionLock','transactionState','storagePrepare','indexDelta','indexRebuild','storageCommit','publishCleanup'];
const quantile = (xs, p) => xs[Math.ceil(xs.length * p) - 1];
const roundMs = ns => Math.round(ns / 1000) / 1000;
const summarize = (names, values) => Object.fromEntries(names.map((name, i) => {
  const ns = values.map(v => v[i]).sort((a,b) => a-b);
  return [name, {p50:roundMs(quantile(ns,.5)), p95:roundMs(quantile(ns,.95)), total:roundMs(ns.reduce((a,b)=>a+b,0))}];
}));
for (const build of ['ordinary', 'race']) {
  let samples = [];
  let native = new Map();
  let count = 0;
  const log = readFileSync(join(process.argv[2], build + '.txt'), 'utf8');
  assert(/^PASS$/m.test(log) && !/WARNING: DATA RACE/.test(log));
  assert(log.includes('--- PASS: TestResearchPairReclaimResume'));
  for (const line of log.split('\n')) {
    const sample = line.match(/RESTART_TRACE \S+ LAB_RECLAIM_PHASE (\d+) ([\w-]+)((?: \d+){7})$/);
    if (sample) samples.push({ ns:BigInt(sample[1]), mode:sample[2], spans:sample[3].trim().split(' ').map(Number) });
    const detail = line.match(/RESTART_TRACE \S+ LAB_RECLAIM_NATIVE (\d+)((?: \d+){8})$/);
    if (detail) native.set(BigInt(detail[1]), detail[2].trim().split(' ').map(Number));
    const match = line.match(/PLACEMENT_RESTART_LOAD (.+)/);
    if (!match) continue;
    const x = JSON.parse(match[1]);
    const start = BigInt(match[1].match(/"ReleaseWallNS":(\d+)/)[1]);
    const within = samples.filter(s => s.ns >= start && s.ns <= start + 2475000000n);
    const deleted = within.filter(s => s.mode === 'deleted');
    assert(deleted.length > 0, 'No completed native deletions sampled');
    const spans = summarize(phases, deleted.map(s => s.spans));
    const details = deleted.map(s => native.get(s.ns));
    if (!process.env.EF_RECLAIM_OUTER_ONLY) assert(details.every(Boolean));
    const nativeSpans = details.every(Boolean) ? summarize(nativePhases, details) : null;
    const pinned = within.filter(s => s.mode === 'pinned');
    const pinnedSpans = pinned.length
      ? summarize(phases.slice(0, 2), pinned.map(s => s.spans)) : null;
    const modes = {};
    for (const s of within) modes[s.mode] = (modes[s.mode] ?? 0) + 1;
    console.log(JSON.stringify({build, arm:x.Arm, modes, deleted:deleted.length, spans, nativeSpans, pinnedSpans}));
    count++;
    samples = [];
    native = new Map();
  }
  assert.equal(count, build === 'ordinary' ? 4 : 2);
}
