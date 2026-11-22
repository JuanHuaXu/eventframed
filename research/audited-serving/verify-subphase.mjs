import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const files = process.argv.slice(2);
const writeModeReplay = files[0] === '--audit-write-mode';
const thresholdReplay = files[0] === '--audit-checkpoint-threshold';
const spacing25Replay = files[0] === '--audit-spacing-25';
const spacingReplay = files[0] === '--audit-spacing' || spacing25Replay;
const reentryReplay = files[0] === '--audit-reentry';
const auditPopulationReplay = files[0] === '--audit-snapshot-population';
const namedWriter = files[0] === '--named-writer';
const partitionReplay = files[0] === '--partitioned-journal' || namedWriter;
const auditPreflightReplay = files[0] === '--audit-maintenance-preflight' || auditPopulationReplay;
const auditLeaseSoak = files[0] === '--audit-maintenance-lease-soak' || auditPreflightReplay || partitionReplay;
const auditLeaseReplay = files[0] === '--audit-maintenance-lease' || auditLeaseSoak;
const checkpointAuditReplay = reentryReplay || auditLeaseReplay;
const phaseReplay = files[0] === '--audit-phase' || spacingReplay || checkpointAuditReplay;
const allAuditOn = writeModeReplay || thresholdReplay || phaseReplay;
if (allAuditOn) files.shift();
const phaseDaemon = phaseReplay ? files.shift() : null;
const phaseDaemons = namedWriter ? phaseDaemon.split(',') : [phaseDaemon];
if (phaseReplay) {
  assert(phaseDaemons.length === 1 || (namedWriter && phaseDaemons.length === 2));
  phaseDaemons.forEach(hash => assert.match(hash, /^[0-9a-f]{64}$/));
}
const phaseArms = auditPopulationReplay ? [true] : auditLeaseSoak ? [true, true]
  : spacingReplay || checkpointAuditReplay ? [true, true, true, true] : [true, false, true];
const floors = [0, 96, 96, 0];
const intervals = spacing25Replay ? [50, 25, 25, 50] : [100, 50, 50, 100];
const thresholds = [16, 256, 256, 16];
const modes = phaseReplay ? phaseArms.map(() => 'direct')
  : thresholdReplay ? thresholds.map(() => 'direct')
  : writeModeReplay ? ['direct', 'journal', 'direct']
  : ['direct', 'journal', 'journal', 'direct'];
if (!allAuditOn && files.length === 7) modes.push('journal', 'journal', 'journal');
const ageUpperMs = [100, 500, 1000, 2000, 4000, 8000, null];
const ageQuantileBounds = (bins, n, q) => {
  if (!n) return null;
  let cumulative = 0;
  const j = bins.findIndex(count => (cumulative += count) >= Math.ceil(q * n));
  return [j ? ageUpperMs[j - 1] : 0, ageUpperMs[j]];
};
const rotation = [60, 120, 180, 180, 60, 120, 120, 180, 60];
const arrivalRates = auditLeaseSoak ? [...rotation, ...rotation] : rotation;
const seconds = auditLeaseSoak ? 180 : 90;
const offers = seconds * 120, recallOffers = offers * .8, deleteOffers = offers / 10;
const testedDaemon = 'ad63995020e52cbae3b3352c9b8bf7372ef3719f659e7e02efc96a13b88557fd';
const routes = ['recall', 'capture', 'delete'];
const cap = 64 * 2**20;
assert.equal(files.length, modes.length);
const raw = files.map(file => {
  const data = readFileSync(file);
  return JSON.parse(file.endsWith('.gz') ? gunzipSync(data) : data);
});
const rows = raw.map((r, i) => {
  const mode = modes[i];
  const sham = partitionReplay ? true : auditPreflightReplay ? false
    : auditLeaseReplay ? i === 0 || (!auditLeaseSoak && i === 3) : allAuditOn || i >= 4;
  const auditOn = allAuditOn || i === 4 || i === 6;
  assert.equal(r.daemonSha256, phaseReplay ? phaseDaemons[i] ?? phaseDaemons[0] : testedDaemon);
  assert.equal(r.batchMode, mode);
  assert.equal(r.rewrite, sham ? 'none' : 'wal');
  assert.equal(r.lease, sham ? 'sham' : 'maintenance');
  assert.equal(r.gapMs, 1000);
  assert.equal(r.seconds, seconds);
  assert.equal(r.corpus, 844 + deleteOffers);
  assert.equal(r.offersPerSecond, 120);
  assert.equal(r.threshold, checkpointAuditReplay ? 16 : phaseReplay ? 256 : thresholdReplay ? thresholds[i] : 16);
  if (spacingReplay) assert.equal(r.auditIntervalMs, intervals[i]);
  if (checkpointAuditReplay) assert.equal(r.auditIntervalMs, 25);
  assert.equal(r.reclaimMiB, auditLeaseReplay ? 32 : reentryReplay ? floors[i] : sham ? 0 : 32);
  assert.equal(r.codec, 'gzip');
  assert.equal(r.checkpointPolicy, 'records');
  assert.equal(r.auditArm, auditOn ? 'on' : 'off');
  assert.equal(r.workerBefore.enabled, auditOn);
  assert.equal(r.workerAfter.enabled, auditOn);
  assert.equal(r.workerBefore.queue_depth + r.workerBefore.running, 0);
  let audit;
  if (auditOn) {
    const first = r.workerBefore, final = r.auditDrain.final;
    assert.equal(first.capacity, 8);
    assert.equal(final.enabled, true);
    assert.equal(final.capacity, first.capacity);
    const count = key => {
      const n = final[key + '_total'] - first[key + '_total'];
      assert(Number.isSafeInteger(n) && n >= 0);
      return n;
    };
    const ageBins = ageUpperMs.map((_, j) => final.completed_age_bins[j] - first.completed_age_bins[j]);
    assert(ageBins.every(n => Number.isSafeInteger(n) && n >= 0));
    const accepted = count('enqueued'), completed = count('completed');
    const stale = count('stale'), failed = count('failed');
    const pending = accepted - completed - stale - failed;
    assert(pending >= 0);
    assert(pending >= final.queue_depth + final.running &&
      pending <= final.queue_depth + final.running + 1);
    assert(accepted > 0);
    assert.equal(completed, ageBins.reduce((a, b) => a + b));
    assert(Number.isFinite(r.auditDrain.observedMs) && r.auditDrain.observedMs >= 0);
    audit = { accepted, completed, stale, failed, pending, ageBins,
      withinOneSecond: ageBins.slice(0, 3).reduce((a, b) => a + b),
      capacityDrops: count('dropped'), deduplicated: count('deduplicated'),
      successfulAgeBoundsMs: Object.fromEntries([.5, .95, .99].map(q =>
        [`p${q * 100}`, ageQuantileBounds(ageBins, completed, q)])),
      pendingAtFirstPostLoadSample: r.workerAfter.enqueued_total -
        r.workerAfter.completed_total - r.workerAfter.stale_total - r.workerAfter.failed_total,
      drainObservedMs: r.auditDrain.observedMs };
    if (phaseReplay) {
      const expectPhases = phaseArms[i];
      assert.equal(r.auditPhases, expectPhases);
      for (const sample of [first, r.workerAfter, final]) {
        assert.equal(sample.research_phases !== undefined, expectPhases);
      }
      if (expectPhases) {
        const before = first.research_phases, after = final.research_phases;
        const delta = (a, b) => {
          const value = a - b;
          assert(Number.isSafeInteger(value) && value >= 0);
          return value;
        };
        const sum = bins => bins.reduce((n, value) => n + value, 0);
        const bins = key => {
          assert.equal(before[key].length, ageUpperMs.length);
          assert.equal(after[key].length, ageUpperMs.length);
          return after[key].map((n, j) => delta(n, before[key][j]));
        };
        const queue = bins('queue_age_bins'), execution = bins('execution_age_bins');
        assert.equal(sum(queue), completed);
        assert.equal(sum(execution), completed);
        const late = Object.fromEntries(['wait_only_late', 'execution_only_late', 'both_late', 'combined_only_late']
          .map(key => [key, delta(after[key], before[key])]));
        assert.equal(sum(Object.values(late)), completed - audit.withinOneSecond);
        assert.equal(late.wait_only_late + late.both_late, sum(queue.slice(3)));
        assert.equal(late.execution_only_late + late.both_late, sum(execution.slice(3)));
        audit.phases = { queue, execution, late };
      }
    }
  } else {
    assert.equal(r.workerAfter.enqueued_total, 0);
    assert.equal(r.auditDrain, undefined);
  }
  assert.equal(r.captureReceipt, true);
  assert.equal(r.index, 'hnsw');
  assert.equal(r.burstTrace.enabled, namedWriter && i === 1);
  if (sham) {
    assert.equal(r.counts, null);
  } else {
    assert.equal(r.counts.length, 3);
    assert(r.counts.every(n => Number.isSafeInteger(n) && n > 0));
    const [syncs, flushes, entries] = r.counts;
    assert(syncs >= flushes && flushes <= entries);
  }
  const [walSyncs, bufferedFlushes, bufferedEntries] = r.counts ?? [null, null, null];
  assert.equal(r.captureGroups.length, 0);
  for (const [j, k] of routes.entries()) {
    const s = r[k], p = r.phases[k];
    assert.equal(s.offered, j ? deleteOffers : recallOffers);
    assert.equal(s.completed + s.rejected, s.offered);
    assert.equal(p.measured, s.completed);
    assert.equal(p.measuredStore, s.completed);
    assert.equal(p.tails.length, s.above100ms);
  }
  assert.deepEqual(r.arrivalRates, arrivalRates);
  assert.equal(r.windows.length, arrivalRates.length);
  let slotStart = 0;
  for (const [j, block] of r.windows.entries()) {
    const rate = arrivalRates[j];
    assert.equal(block.rate, rate);
    assert.equal(block.activeStartSeconds, j * 10);
    assert.equal(block.wallStartMs, j * 10000 + Math.floor(j / 3) * 1000);
    assert.equal(block.slotStart, slotStart);
    assert.equal(block.offerCount, rate * 10);
    for (const [k, route] of routes.entries()) {
      const s = block[route];
      assert.equal(s.offered, k ? rate : rate * 8);
      assert.equal(s.completed + s.rejected, s.offered);
      assert.equal(s.above100ms, r.phases[route].tails.filter(t =>
        t.slot >= slotStart && t.slot < slotStart + block.offerCount).length);
    }
    slotStart += block.offerCount;
  }
  assert.equal(slotStart, offers);
  assert.deepEqual(r.byRate.map(b => b.rate), [60, 120, 180]);
  const byRate = r.byRate.map(b => {
    const sum = (route, field) => r.windows.filter(w => w.rate === b.rate)
      .reduce((n, w) => n + w[route][field], 0);
    for (const k of routes) {
      for (const field of ['offered', 'completed', 'rejected', 'above100ms']) {
        assert.equal(b[k][field], sum(k, field));
      }
    }
    return { rate: b.rate, offered: b.rate * seconds / 3,
      p99: Object.fromEntries(routes.map(k => [k, b[k].p99])),
      misses: routes.reduce((n, k) => n + b[k].above100ms, 0),
      rejected: routes.reduce((n, k) => n + b[k].rejected, 0) };
  });
  assert.equal(r.recallByOffer.length, r.recall.completed);
  assert.equal(new Set(r.recallByOffer.map(x => x[0])).size, r.recall.completed);
  assert.equal(r.recallByOffer.filter(x => x[2]).length, r.hits);
  assert(r.recallByOffer.every(([slot, digest, hit]) => Number.isSafeInteger(slot) &&
    slot >= 0 && slot < offers && slot % 10 !== 0 && slot % 10 !== 5 &&
    /^[a-f0-9]{64}$/.test(digest) && typeof hit === 'boolean'));
  assert.equal(r.beforeRestart.length, 16);
  assert.equal(r.recovery.length, 16);
  const restartDifferences = r.beforeRestart.filter((a, j) => {
    const b = r.recovery[j];
    return a.error || b.error || a.leak || b.leak || !a.digest || a.digest !== b.digest || a.hit !== b.hit;
  }).length;
  const gapCount = seconds / 30 - 1;
  assert.equal(r.leases.length, gapCount);
  const leasesPass = sham
    ? r.leases.every(l => !l.compacted && l.elapsedMs <= 1000) && !r.leaseSpace.length
    : r.leases.every(l => l.compacted && l.elapsedMs <= 1000 && l.afterBytes < l.beforeBytes) &&
      r.leaseSpace.length === gapCount && r.leaseSpace.every(s => s.ok && s.current + s.replacement <= cap);
  const inlineCompactions = r.checkpoints.filter(c => c.relativeStartMs >= 0 && c.reclaim[0]?.attempted).length;
  return { mode, walSyncs, bufferedFlushes, bufferedEntries, byRate,
    auditArm: r.auditArm, lease: r.lease, ...(audit ? { audit } : {}),
    entriesPerBufferedFlush: r.counts ? bufferedEntries / bufferedFlushes : null,
    p99: Object.fromEntries(routes.map(k => [k, r[k].p99])), hits: r.hits,
    worstMissMs: Math.max(...routes.flatMap(k => r.phases[k].tails.map(t => t.ms)), 0) || null,
    misses: routes.reduce((n, k) => n + r[k].above100ms, 0),
    rejected: routes.reduce((n, k) => n + r[k].rejected, 0),
    leaks: r.leaks, errors: r.errors, leasesPass, inlineCompactions, restartDifferences,
    leasePeakBytes: Math.max(0, ...r.leaseSpace.map(s => s.current + s.replacement)),
    restartHits: r.recovery.filter(p => p.hit).length, retry: r.deletedRetry };
});
const compare = (reference, r) => {
  const base = new Map(reference.recallByOffer.map(([slot, digest, hit]) => [slot, [digest, hit]]));
  const common = r.recallByOffer.filter(([slot]) => base.has(slot));
  const changed = common.filter(([slot, digest, hit]) =>
    digest !== base.get(slot)[0] || hit !== base.get(slot)[1]);
  return { common: common.length,
    mismatches: changed.length, gainedHits: changed.filter(([slot, , hit]) => hit && !base.get(slot)[1]).map(([slot]) => slot),
    lostHits: changed.filter(([slot, , hit]) => !hit && base.get(slot)[1]).map(([slot]) => slot) };
};
const serving = r => !r.misses && !r.rejected && !r.leaks && r.leasesPass &&
  !r.inlineCompactions && !r.restartDifferences && r.retry.status === 410;
const fresh = ({ audit: a }) => a.accepted === a.withinOneSecond;
if (allAuditOn) {
  const parity = raw.slice(1).map(r => compare(raw[0], r));
  const byArm = rows.map((r, i) => {
    const data = raw[i];
    const checkpoints = data.checkpoints.filter(c => c.relativeStartMs >= 0);
    const overlap = routes.flatMap(route => data.phases[route].tails).filter(tail => {
      const w = data.windows.find(b => tail.slot >= b.slotStart && tail.slot < b.slotStart + b.offerCount);
      const start = w.wallStartMs + (tail.slot - w.slotStart) * 1000 / w.rate;
      return checkpoints.some(c => start <= c.relativeStartMs + c.elapsedUs / 1000 &&
        c.relativeStartMs <= start + tail.ms);
    }).length;
    const storage = {};
    if (thresholdReplay || phaseReplay) {
      const peakBytes = Math.max(data.sampledStoragePeakBytes, data.databaseBytes);
      const restartHealthMs = data.restartHealthMs;
      assert(Number.isSafeInteger(peakBytes) && peakBytes > 0);
      assert(Number.isFinite(restartHealthMs) && restartHealthMs > 0);
      assert(checkpoints.every(c => c.dirtyBytes >= data.threshold * 2**20 || c.dirtyOps >= 65536));
      Object.assign(storage, { thresholdMiB: data.threshold, peakBytes,
        postDrainPrimaryBytes: data.databaseBytes, restartHealthMs,
        budgetPass: peakBytes <= cap && restartHealthMs <= 1000,
        probeCheckpoints: data.probeCheckpoints });
      if (spacingReplay || checkpointAuditReplay) {
        assert(Number.isFinite(data.processCpuSeconds) && data.processCpuSeconds > 0);
        Object.assign(storage, { intervalMs: data.auditIntervalMs, processCpuSeconds: data.processCpuSeconds });
      }
      if (checkpointAuditReplay) {
        const reclaim = checkpoints.filter(c => c.ok).map(c => {
          assert.equal(c.reclaim.length, 1);
          assert.equal(c.phases.length, 1);
          const [trace] = c.reclaim, [phases] = c.phases;
          assert.equal(phases.length, 9);
          assert(phases.every(us => Number.isSafeInteger(us) && us >= 0));
          assert(Number.isSafeInteger(trace.fileBytes) && trace.fileBytes > 0 &&
            Number.isSafeInteger(trace.compactBytes) && trace.compactBytes > 0);
          const reclaimable = trace.fileBytes - trace.compactBytes;
          assert.equal(trace.eligible, trace.fileBytes > 2 * trace.compactBytes);
          assert.equal(trace.attempted, trace.eligible && reclaimable >= data.reclaimMiB * 2**20);
          assert(!trace.compacted || trace.attempted);
          return { ...trace, reclaimable, elapsedMs: c.elapsedUs / 1000,
            relativeStartMs: c.relativeStartMs, postCommitMs: phases.at(-1) / 1000 };
        });
        Object.assign(storage, { reclaimFloorMiB: data.reclaimMiB, reclaim,
          observedBudgetPass: storage.budgetPass && reclaim.every(t => t.fileBytes <= cap) });
      }
      if (auditLeaseReplay) {
        assert(data.auditLeases.every(t => typeof t.inFlight === 'boolean' &&
          Number.isSafeInteger(t.waitedUs) && t.waitedUs >= 0));
        const active = data.lease === 'maintenance';
        if (!active) assert.equal(data.auditLeases.length, 0);
        else {
          assert(data.auditLeases.length >= data.leaseSpace.length && data.auditLeases.length <= data.leases.length);
          assert.equal(data.leaseSpace.filter(l => l.ok).length, data.leases.filter(l => l.compacted).length);
          assert(data.leaseSpace.every(l => l.rewrite === 'wal' && l.limit === cap &&
            (!l.ok || l.current + l.replacement <= cap)));
        }
        Object.assign(storage, { auditLeases: data.auditLeases,
          maintenance: data.leases, leaseSpace: data.leaseSpace });
      }
      if (auditPreflightReplay) {
        const previewOn = auditPopulationReplay || i === 1;
        assert.equal(data.auditPreflight, previewOn);
        assert(data.preflights.every(t => typeof t.ok === 'boolean' &&
          [t.current, t.replacement, t.elapsedUs].every(n => Number.isSafeInteger(n) && n >= 0) &&
          (!t.ok || (t.current > 0 && t.replacement > 0 && t.current + t.replacement <= cap))));
        if (!previewOn) assert.equal(data.preflights.length, 0);
        else assert(data.preflights.filter(t => t.ok).length >= data.auditLeases.length);
        Object.assign(storage, { preflights: data.preflights });
      }
      if (auditPopulationReplay) {
        assert.equal(data.auditLeases.length + data.leaseSpace.length, 0);
        assert(data.leases.every(l => !l.compacted));
        const measured = data.preflights.filter(p => p.replacement > 0);
        assert(measured.length > 0);
        assert.equal(data.snapshotPopulations.length, measured.length);
        for (const [i, p] of data.snapshotPopulations.entries()) {
          const known = new Set(['commit_catalog', 'snapshot_overhead', 'frontier_journal', 'bayesian_other',
            'live_event', 'deleted_event', 'other_current',
            ...['event_history', 'bayesian_history', 'frontier_journal_history', 'other_history']
              .flatMap(name => [name + '_open', name + '_closed'])]);
          assert.equal(p.source_bytes, measured[i].current);
          assert.equal(p.replacement_bytes, measured[i].replacement);
          const buckets = Object.entries(p.buckets);
          assert(buckets.every(([key, b]) => known.has(key) && Number.isSafeInteger(b.count) && b.count >= 0 &&
            Number.isSafeInteger(b.bytes) && b.bytes >= 0));
          assert.equal(buckets.reduce((n, [, b]) => n + b.bytes, 0), p.snapshot_bytes);
          assert.equal(p.snapshot_bytes + p.graph_wal_bytes + p.layout_bytes, p.replacement_bytes);
          const journal = p.buckets.frontier_journal ?? { count: 0, bytes: 0 };
          assert(Number.isSafeInteger(p.journal_payload_bytes) && p.journal_payload_bytes >= 0 &&
            p.journal_payload_bytes <= journal.bytes);
          assert(Number.isSafeInteger(p.journal_payload_count) && p.journal_payload_count >= 0 &&
            p.journal_payload_count <= journal.count);
        }
        Object.assign(storage, { snapshotPopulations: data.snapshotPopulations });
      }
      if (partitionReplay) {
        const journalPartitions = namedWriter || i === 0 ? 1 : 4;
        assert.equal(data.journalPartitions, journalPartitions);
        const peaks = data.journalPeakBytes, end = data.endStorage;
        assert.equal(peaks.length, journalPartitions);
        assert.equal(end.journals.length, journalPartitions);
        assert(peaks.every((n, j) => Number.isSafeInteger(n) && n >= end.journals[j]));
        assert([...end.journals, end.primaryBytes, end.rankBytes]
          .every(n => Number.isSafeInteger(n) && n > 0));
        assert.equal(end.total, end.journals.reduce((n, b) => n + b, end.primaryBytes + end.rankBytes));
        assert(Number.isSafeInteger(data.fullStoragePeakBytes) && data.fullStoragePeakBytes >= end.total);
        Object.assign(storage, { journalPartitions, journalPeakBytes: peaks,
          largestJournalPeakBytes: Math.max(...peaks), fullStoragePeakBytes: data.fullStoragePeakBytes,
          fullStorageBudgetPass: data.fullStoragePeakBytes <= cap, endStorage: end });
      }
    }
    return { servingPass: serving(r) && checkpoints.every(c => c.ok),
      auditFreshnessPass: fresh(r), checkpointCount: checkpoints.length,
      missesOverlappingCheckpoint: overlap, ...storage, ...r };
  });
  const parityPass = auditPopulationReplay ? null : parity.every(r => r.common === recallOffers && !r.mismatches);
  let spacing = {};
  if (spacingReplay) {
    const control = [byArm[0], byArm[3]], candidates = byArm.slice(1, 3);
    const late = r => r.audit.completed - r.audit.withinOneSecond;
    const timelyComponentPass = candidates.every(r => control.every(c =>
      r.audit.withinOneSecond > c.audit.withinOneSecond && late(r) < late(c) &&
      r.audit.completed >= c.audit.completed && r.audit.capacityDrops <= c.audit.capacityDrops));
    spacing = { timelyComponentPass, candidatePass: parityPass && timelyComponentPass &&
      candidates.every(r => r.servingPass && r.auditFreshnessPass && r.budgetPass) };
  }
  if (reentryReplay) {
    const controls = [byArm[0], byArm[3]], candidates = byArm.slice(1, 3);
    const observedDeferral = controls.every(r => r.reclaim.some(t => t.compacted)) &&
      candidates.every(r => r.reclaim.some(t => t.eligible && !t.attempted) && !r.inlineCompactions);
    const reentryServingPass = observedDeferral && candidates.every(r => r.servingPass);
    spacing = { observedDeferral, reentryServingPass, candidatePass: parityPass && reentryServingPass &&
      candidates.every(r => r.auditFreshnessPass && r.observedBudgetPass) };
  }
  if (auditLeaseReplay && !auditPopulationReplay && !partitionReplay) {
    const candidates = byArm.slice(1, 3);
    const leaseComponentPass = candidates.every(r => r.leasesPass && r.observedBudgetPass);
    spacing = { leaseComponentPass, witnessedInFlight: candidates.flatMap(r => r.auditLeases).filter(t => t.inFlight).length,
      candidatePass: parityPass && leaseComponentPass &&
      candidates.every(r => r.servingPass && r.auditFreshnessPass) };
  }
  if (partitionReplay && !namedWriter) {
    const [control, candidate] = byArm;
    const smallerJournalUnit = candidate.largestJournalPeakBytes < control.largestJournalPeakBytes;
    spacing = { smallerJournalUnit, candidatePass: smallerJournalUnit && parityPass &&
      candidate.servingPass && candidate.auditFreshnessPass &&
      candidate.observedBudgetPass && candidate.fullStorageBudgetPass };
  }
  console.log(JSON.stringify({ ageUpperMs, byArm, parityPass, parity,
    ...spacing,
    ...(thresholdReplay ? { candidateParity: compare(raw[1], raw[2]),
      parityAgainstFinalControl: raw.slice(1, 3).map(r => compare(raw[3], r)),
      candidatePass: parityPass && byArm.slice(1, 3)
      .every(r => r.servingPass && r.auditFreshnessPass && r.budgetPass) } : {}) }, null, 2));
  process.exit(0);
}
const parity = raw.slice(1, 4).map(r => compare(raw[0], r));
const baselineMinSyncs = Math.min(rows[0].walSyncs, rows[3].walSyncs);
const reductions = rows.slice(1, 3).map(r => ({ mode: r.mode,
  fractionFewerThanBestControl: 1 - r.walSyncs / baselineMinSyncs }));
const servingPass = rows.slice(1, 3).every(serving);
const parityPass = parity.every(r => r.common === 8640 && !r.mismatches);
const audits = rows.slice(4).filter(r => r.audit);
console.log(JSON.stringify({ servingPass, parityPass, reductions, rows, parity,
  ...(audits.length ? { ageUpperMs, auditServingPass: audits.every(serving),
    auditFreshnessPass: audits.every(fresh),
    matchedAuditOffServingPass: serving(rows[5]),
    auditParity: [raw[4], raw[6]].map(r => compare(raw[5], r)) } : {}) }, null, 2));
