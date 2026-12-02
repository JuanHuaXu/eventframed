import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  assert(log.includes('FROZEN_BAD_PROOF retained_frozen=true blocked_rotation=true'));
  const life=[...log.matchAll(/FROZEN_LIFECYCLE rows=32 rotations=3 adoptions=2 cap=true pinned=true successor_us=(\d+) paused_total_us=(\d+) second_adopt_us=(\d+) reopen_us=(\d+)$/gm)];
  assert.equal(life.length,1);
  const [successorMs,pausedTotalMs,secondAdoptMs,reopenMs]=life[0].slice(1).map(x=>+x/1000);
  assert(pausedTotalMs>=successorMs);
  console.log(JSON.stringify({build,rows:32,rotations:3,adoptions:2,successorMs,pausedTotalMs,secondAdoptMs,reopenMs}));
  const cuts=[...log.matchAll(/FROZEN_CRASH (\w+) archives_at_reopen=(\d+) rows=17 reopen_us=(\d+)$/gm)];
  assert.deepEqual(cuts.map(x=>x[1]),['verified','uncommitted','committed']);
  for(const [,cut,archived,elapsed] of cuts){
    assert.equal(+archived,cut==='committed'?1:0);
    console.log(JSON.stringify({build,cut,archivesAtReopen:+archived,replayedRows:17,reopenMs:+elapsed/1000}));
  }
}
