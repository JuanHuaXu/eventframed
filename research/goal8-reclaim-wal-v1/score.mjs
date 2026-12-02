import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const names = ['lockWait','encode','append','sync','apply','checkpointCheck'];
const ms = n => Math.round(n / 1000) / 1000;
const quantile = (x, p) => x[Math.ceil(x.length*p) - 1];
const total = x => x.reduce((a,b) => a+b, 0);
for (const build of ['ordinary','race']) {
  const log = readFileSync(join(process.argv[2], build + '.txt'), 'utf8');
  assert(/^PASS$/m.test(log) && !/WARNING: DATA RACE/.test(log));
  let data = new Map(), commits = new Map(), seen = 0;
  for (const line of log.split('\n')) {
    const w = line.match(/RESTART_TRACE \S+ LAB_RECLAIM_WAL (\d+)((?: \d+){6})$/);
    if (w) {
      assert(!data.has(BigInt(w[1])));
      data.set(BigInt(w[1]), w[2].trim().split(' ').map(Number));
    }
    const n = line.match(/RESTART_TRACE \S+ LAB_RECLAIM_NATIVE (\d+)((?: \d+){8})$/);
    if (n) commits.set(BigInt(n[1]), Number(n[2].trim().split(' ')[6]));
    const r = line.match(/PLACEMENT_RESTART_LOAD (.+)/);
    if (!r) continue;
    const x = JSON.parse(r[1]), start = BigInt(r[1].match(/"ReleaseWallNS":(\d+)/)[1]);
    assert.deepEqual([...data.keys()], [...commits.keys()]);
    const window = [...data].filter(([t]) => t >= start && t <= start + 2475000000n);
    assert(window.length > 0);
    const committed = total(window.map(([t, phases]) => {
      const full = commits.get(t);
      assert(full >= total(phases) && phases[3] > 0);
      return full;
    }));
    const phases = Object.fromEntries(names.map((name, i) => {
      const xs = window.map(([, v]) => v[i]).sort((a,b)=>a-b);
      return [name, {sumMs:ms(total(xs)), p50Ms:ms(quantile(xs,.5)), p95Ms:ms(quantile(xs,.95)), maxMs:ms(xs.at(-1))}];
    }));
    const sync = total(window.map(([,v])=>v[3]));
    console.log(JSON.stringify({build, arm:x.Arm, pairs:window.length, commitTotalMs:ms(committed),
      syncFraction:sync/committed, phases}));
    data = new Map();
    commits = new Map();
    seen++;
  }
  assert.equal(seen, build === 'ordinary' ? 4 : 2);
}
