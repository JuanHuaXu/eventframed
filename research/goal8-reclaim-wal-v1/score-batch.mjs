import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for (const build of ['ordinary','race']) {
  const log = readFileSync(join(process.argv[2], 'batch-' + build + '.txt'), 'utf8');
  assert(/^PASS$/m.test(log) && !/WARNING: DATA RACE/.test(log));
  assert(log.includes('--- PASS: TestResearchPairReclaimResume'));
  assert(log.includes('--- PASS: TestResearchDurableDeleteBatch'));
  const trials = [...log.matchAll(/RECLAIM_BATCH (\{.*\})$/gm)].map(m=>JSON.parse(m[1]));
  assert.equal(trials.length, 48);
  for (const [arm, batch] of [2,4,4,2].entries()) {
    const rows = trials.filter(x => x.Arm === arm);
    assert.deepEqual(rows.map(x=>x.Trial), Array.from({length:12},(_,i)=>i));
    assert(rows.every(x => x.Batch === batch && x.Syncs === 4/batch && x.ElapsedNS > x.SyncNS));
    const median = key => {
      const vals = rows.map(x=>x[key]).sort((a,b)=>a-b);
      return (vals[5]+vals[6])/2e6;
    };
    console.log(JSON.stringify({build, arm, batch, trials:rows.length,
      medianTotalMs:median('ElapsedNS'), medianSyncMs:median('SyncNS')}));
  }
}
