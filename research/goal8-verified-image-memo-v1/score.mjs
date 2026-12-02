import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const indices = n => Array.from({length:n}, (_, i) => i);
for (const [build, arms] of [['ordinary', ['warm','memo','memo','warm']], ['race', ['warm','memo']]]) {
  const log = readFileSync(join(process.argv[2], build + '.txt'), 'utf8');
  assert(/^PASS$/m.test(log) && !/WARNING: DATA RACE/.test(log));
  assert(log.includes('--- PASS: TestResearchViewMemoGuard'));
  const seen = [];
  let traces = [], memo = [], handoffs = 0, coldBuilds = 0;
  for (const line of log.split('\n')) {
    const p = line.match(/PRESSURE_TRACE \S+ (\{.*\})$/);
    if (p) traces.push(JSON.parse(p[1]));
    const m = line.match(/LAB_VIEW_MEMO hits=(\d+) checks=(\d+)/);
    if (m) memo.push({hits:Number(m[1]), checks:Number(m[2])});
    if (line.includes('RESTART_TRACE') && line.includes('LAB_IMAGE_HANDOFF hit ')) handoffs++;
    if (line.includes('RESTART_TRACE') && line.includes('LAB_IMAGE_BUILD ')) coldBuilds++;
    const r = line.match(/PLACEMENT_RESTART_LOAD (.+)/);
    if (!r) continue;
    const x = JSON.parse(r[1]);
    seen.push(x.Arm);
    assert.equal(handoffs, 1);
    assert.equal(coldBuilds, 0);
    if (!process.env.EF_MEMO_NO_COUNTERS) {
      assert.equal(memo.some(a => a.hits > 0 && a.checks > 0), x.Arm === 'memo');
    }
    assert.deepEqual(x.Writes.map(w => w.Index), indices(96));
    assert.deepEqual(x.Samples.map(w => w.Index), indices(400));
    assert(x.Samples.filter(w => w.Status === 200).every(w => w.Valid));
    const ack = x.Writes.filter(w => w.Status === 200);
    assert(ack.every(w => w.Ack));
    assert.equal(x.RetiredWrites, ack.length);
    assert.equal(x.DuplicateWrites, ack.length);
    const start = x.ReleaseWallNS / 1e6;
    const steps = traces.filter(e => Date.parse(e.time) >= start && Date.parse(e.time) <= start + 2475 &&
      e.msg === 'placement step sample' && e.rows > 0);
    const phaseMs = {};
    for (const step of steps) {
      for (const [k, v] of Object.entries(step.us)) phaseMs[k] = (phaseMs[k] ?? 0) + v / 1000;
    }
    const recall = x.Samples.filter(w => w.Status === 200 && w.Valid && w.ElapsedUS < 100000).length;
    const capture = ack.filter(w => w.ElapsedUS < 100000).length;
    console.log(JSON.stringify({build, arm:x.Arm, recall, capture, acked:ack.length,
      exitToReadyMs:x.ExitToReadyUS/1000, unreadyMs:x.UnreadyToReadyUS/1000,
      placed:steps.reduce((a,e) => a + e.rows, 0), phaseMs, catchup:x.CatchupImages,
      pass:recall >= 396 && capture === 96 && x.CatchupImages <= 8, memo}));
    traces = []; memo = []; handoffs = 0; coldBuilds = 0;
  }
  assert.deepEqual(seen, arms);
}
