import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const here = fileURLToPath(new URL('.', import.meta.url));
const dir = process.argv[2] ?? here;
const old = join(here, '../goal8-capture-group-paired-load-v1/score.mjs');
const arms = ['group-high-small', 'group-high', 'group-fixed-backup', 'group-high-backup', 'group-high-small-backup'];
const tagged = 'WATER_LOAD ';
function read(k) {
  try { return readFileSync(join(dir, k + '.txt'), 'utf8'); }
  catch (e) {
    if (e.code !== 'ENOENT') throw e;
    return gunzipSync(readFileSync(join(dir, k + '.txt.gz'))).toString('utf8');
  }
}
let source = readFileSync(old, 'utf8');
function one(a, b) {
  assert.equal(source.split(a).length, 2, a);
  source = source.replace(a, () => b);
}
one("const arms=['single','group','single-backup','group-backup'];", `const ordinaryArms=${JSON.stringify(arms)};`);
one("const raw=read(k),tag='CAPTURE_GROUP ',groups={};", `const raw=read(k),tag='${tagged}',groups={};
  const arms=k==='race'?['group-high-backup','group-high-small-backup']:ordinaryArms;`);
one('const offers=', 'const shortOffers=');
one('assert.equal(r.rotations.length,3);', `assert.equal(r.rotations.length,40);
    const offers=Array.from({length:4},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();`);
one('assert.equal(xs.length,n);', 'assert.equal(xs.length,n*4);');
one("['steady/108761','steady/699281','burst/108761','burst/699281']", "['mixed/414197','mixed/786433']");
one("['burst/108761']", "['burst/414197']");
const cut = source.indexOf('\nconst gates=');
assert.ok(cut > 0);
source = source.slice(0, cut) + '\nconsole.log(JSON.stringify({ordinary,race}));';
const base = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-', dir], {input: source, encoding: 'utf8'}));
for (const k of ['control', 'control-race']) {
  const log = read(k);
  for (const n of ['TestResearchEarlyPartBudget','TestResearchMergeWindow/false','TestResearchMergeWindow/true',
    'TestResearchMergeWindowCuts/compact-before-authority','TestResearchMergeWindowCuts/compact-after-authority',
    'TestResearchCompactArchiveIsolation','TestResearchLocalCompactedPair']) {
    assert.ok(log.includes('--- PASS: ' + n + ' ('), 'missing directed control ' + n);
  }
}
function plan(w, small) {
  const c = w.Compact;
  if (!c.WindowBytes?.length) {
    assert.ok(w.Status === 'conflict' || w.Status === 'below-watermark', 'missing plan');
    return;
  }
  assert.equal(c.Small, small);
  assert.ok(c.WindowBytes.length >= 4 && c.WindowBytes.length <= 32);
  assert.ok(Number.isSafeInteger(c.PlanFirst) && c.PlanFirst >= 0 && (c.PlanFirst === 0 || c.WindowBytes.length === 32));
  const windows = c.WindowBytes.slice(3).map((_, i) => {
    const xs = c.WindowBytes.slice(i, i + 4);
    assert.ok(xs.every(x => Number.isSafeInteger(x) && x > 0));
    return xs.reduce((s, x) => s + x, 0);
  });
  const best = Math.min(...windows);
  if (small && best > (128 << 20)) {
    assert.equal(w.Status, 'budget');
    assert.equal(c.InputBytes, 0);
    return;
  }
  const chosen = small ? windows.lastIndexOf(best) : windows.length - 1;
  assert.equal(c.Start, c.PlanFirst + chosen, 'selected window is not the expected contiguous slice');
  if (windows[chosen] <= (128 << 20)) assert.equal(c.InputBytes, windows[chosen], 'selected bytes disagree');
  else assert.equal(w.Status, 'budget');
  assert.ok(Number.isSafeInteger(c.PriorOutputs) && c.PriorOutputs >= 0 && c.PriorOutputs <= 4);
}
function offer(op, block, j, burst) {
  const t = block * 6e9;
  if (op === 'audit') return t + Math.floor(j / 3) * 250e6 + 3e6;
  if (op === 'capture') return t + (burst ? Math.floor(j / 4) * 100 + j % 4 * 2 : j * 25) * 1e6;
  return t + ((burst ? Math.floor(j / 10) * 100 + j % 10 * 2 : j * 10) + 1) * 1e6;
}
function p95(xs) {
  return xs.length ? xs.slice().sort((a,b) => a-b)[Math.ceil(.95*xs.length)-1] : null;
}
function inventory(k) {
  const out = {};
  for (const l of read(k).split('\n').filter(l => l.startsWith(tagged))) {
    const r = JSON.parse(l.slice(tagged.length)), id = r.arrival + '/' + r.seed, arm = r.maintenance;
    for (const [op, n] of [['capture', 240], ['recall', 600], ['audit', 72]]) for (const [i,x] of r[op].entries()) {
      const block = Math.floor(i / n);
      const burst = r.arrival === 'burst' || (block + (r.seed === 786433 ? 1 : 0)) % 2 === 1;
      assert.equal(x.offer, offer(op, block, i % n, burst), 'offered workload mismatch');
    }
    const fixed = arm === 'group-fixed-backup', small = arm.includes('-small');
    const work = r.compaction ?? [];
    assert.equal(work.length + r.compaction_drops, r.compaction_requests);
    assert.ok(r.compaction_requests <= 40 && r.compaction_drops >= 0);
    if (fixed) assert.equal(r.compaction_requests, 10);
    let last = 0, end = 0;
    for (const w of work) {
      assert.ok(w.Requested > last && w.Requested <= 40 && w.Begin >= end && w.End >= w.Begin);
      assert.ok(['published', 'conflict', 'budget', 'below-watermark'].includes(w.Status));
      assert.ok(w.Reclaimed >= 0 && w.Reclaimed <= 4);
      if (fixed) assert.equal(w.Requested % 4, 0);
      else assert.equal(w.Frozen < 27, w.Status === 'below-watermark', 'invalid watermark decision');
      if (w.Status === 'published') assert.ok(w.Compact.Inputs === 4 && w.Compact.Rows >= 0 &&
        w.Compact.Build > 0 && w.Compact.Publish > 0);
      plan(w, small);
      last = w.Requested;
      end = w.End;
    }
    const success = work.filter(w => w.Status === 'published');
    assert.ok(success.length > 0, 'replay did not exercise publication');
    const before = r.parts_before_drain, after = r.parts_after_drain;
    assert.equal(before.Shape.Frozen, 40 - 3 * success.length);
    assert.equal(after.Shape.Frozen, before.Shape.Frozen);
    assert.equal(before.Shape.Retired, success.length * 4 - work.reduce((sum, w) => sum + w.Reclaimed, 0));
    assert.equal(after.Shape.Retired, before.Shape.Retired - r.drained);
    assert.equal(before.RootSQLite.Files - after.RootSQLite.Files, r.drained);
    assert.ok(!before.Shape.Pending && !after.Shape.Pending && r.reopen_ns > 0);
    const sealed = (r.backups ?? []).filter(b => b.status === 'sealed');
    for (const b of sealed) {
      assert.ok(b.restore_alloc > 0, 'missing restore counter');
      assert.ok(b.seal >= b.staged, 'seal callback runs before stage callback');
    }
    assert.equal(after.Archives, sealed.length);
    assert.deepEqual(before.ArchiveFiles, after.ArchiveFiles);
    (out[id] ??= {})[arm] = {
      requests: r.compaction_requests, dropped: r.compaction_drops,
      statuses: Object.fromEntries(['published', 'budget', 'conflict', 'below-watermark'].map(s => [s, work.filter(w => w.Status === s).length])),
      rows: work.reduce((n,w) => n + w.Compact.Rows, 0),
      bytes: work.reduce((n,w) => n + w.Compact.InputBytes, 0),
      reusedOutputs: work.reduce((n,w) => n + w.Compact.PriorOutputs, 0),
      buildNS: work.reduce((n,w) => n + w.Compact.Build, 0), peakBuildNS: Math.max(...work.map(w => w.Compact.Build)),
      publishNS: work.reduce((n,w) => n + w.Compact.Publish, 0), reopenNS: r.reopen_ns,
      backupSealedAndVerified: sealed.length, refused: (r.backups ?? []).filter(b => b.status !== 'sealed').map(b => b.status),
      postCallbackP95NS: p95(sealed.map(b => b.done - b.seal)),
      heldP95NS: p95(sealed.map(b => b.hold_ns)),
      missesByBlock: Object.fromEntries([['capture',1e8],['recall',1e8],['audit',2e7]].map(([op,budget]) => {
        const counts = [0,0,0,0];
        for (const x of r[op]) if (x.status !== 200 || x.done - x.offer > budget) counts[Math.floor(x.offer/6e9)]++;
        return [op,counts];
      })),
      frozenAtEnd: after.Shape.Frozen,
    };
  }
  return out;
}
const data = {ordinary: inventory('ordinary'), race: inventory('race')};
const within = (a,b) => ['capture','recall'].every(k => a[k].p99NS <= 1.05 * b[k].p99NS);
const gates = Object.fromEntries(Object.entries(base.ordinary).map(([id,g]) => {
  const target = g['group-high-small-backup'];
  const absolute = ['capture','recall','audit'].every(k => target[k].missed === 0);
  const vsFixed = within(target,g['group-fixed-backup']);
  const vsSuffix = within(target,g['group-high-backup']);
  const vsNoBackup = within(target,g['group-high-small']);
  return [id,{absolute,vsFixed,vsSuffix,vsNoBackup,exactTimelyPairs: target.restored,
    joint: absolute && vsFixed && vsSuffix && vsNoBackup && target.restored === 24}];
}));
console.log(JSON.stringify({...base,work:data,gates}, null, 2));
