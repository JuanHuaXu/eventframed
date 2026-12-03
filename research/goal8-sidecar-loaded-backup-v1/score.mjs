import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const dir = process.argv[2] ?? fileURLToPath(new URL('.', import.meta.url));
const control = readFileSync(join(dir, 'control.txt'), 'utf8');
const raw = gunzipSync(readFileSync(join(dir, 'ordinary.txt.gz'))).toString('utf8');
for (const name of ['corpus stale', 'journal stale', 'idle restored']) {
  assert.ok(control.includes('OPTIMISTIC_CONTROL ' + name));
}
assert.match(control, /--- PASS: TestPairedBackup/);
assert.match(raw, /panic: test timed out after 3m0s/);
assert.match(raw, /TestHandlerAuditTrace\/burst\/108127\/optimistic \(/);
assert.match(raw, /indexPersistenceBridge\)\.SerializeIndexAt/);
assert.match(raw, /Database\)\.GetCollection/);
assert.match(raw, /Store\)\.PutBayesianJournal/);

const tag = 'LOADED_PAIR ';
const rows = raw.split('\n').filter(line => line.startsWith(tag)).map(line => JSON.parse(line.slice(tag.length)));
const expected = ['steady/108127/none', 'steady/108127/fenced', 'steady/108127/optimistic',
  'steady/498331/optimistic', 'steady/498331/fenced', 'steady/498331/none',
  'burst/108127/none', 'burst/108127/fenced'];
assert.deepEqual(rows.map(x => [x.arrival, x.seed, x.maintenance].join('/')), expected);
const completed = Object.fromEntries(rows.map((row, i) => {
  assert.equal(row.width, 4);
  const status = { none: 'not-offered', fenced: 'sealed', optimistic: 'stale' }[row.maintenance];
  assert.equal(row.backup.status, status);
  const backupNS = row.backup.done - row.backup.began;
  if (status !== 'not-offered') assert.ok(row.backup.began >= 805e6 && backupNS > 0);
  if (status === 'sealed') assert.ok(row.backup.snapshot > 0 && row.backup.journal_rows > 0);
  const stats = { status, backupNS };
  for (const [key, n, budget, p] of [['capture', 80, 1e8, .99], ['recall', 200, 1e8, .99],
    ['audit', 24, 2e7, .95]]) {
    const offers = row[key];
    assert.equal(offers.length, n);
    const success = offers.filter(x => x.status === 200).length;
    if (key !== 'audit') assert.equal(success, row.durable[key]);
    for (const x of offers) assert.ok(x.done >= x.enqueue && x.enqueue >= x.offer);
    const times = offers.map(x => x.done - x.offer).sort((a, b) => a - b);
    stats[key] = { offered: n, success, missed: offers.filter(x => x.status !== 200 ||
      x.done - x.offer > budget).length, quantileNS: times[Math.ceil(p * n) - 1] };
  }
  for (const a of row.audit) {
    assert.equal(a.lsn, row.capture.filter(x => x.status === 200 && x.published <= a.enqueue)
      .at(-1)?.lsn ?? row.start_lsn);
  }
  return [expected[i], stats];
}));
console.log(JSON.stringify({ ordinary: { completed, planned: 12, timeout: 'burst/108127/optimistic' },
  race: 'not run', gateMet: false }, null, 2));
