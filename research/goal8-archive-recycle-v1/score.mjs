import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  assert(log.includes('RECYCLE_MISSING_REPLACEMENT fail_closed=true source_still_present=true'));
  const life=[...log.matchAll(/RECYCLE_LIFECYCLE rows=17 source_pin=true new_pin_compatible=true merge_us=(\d+) recycle_us=(\d+) reopen_us=(\d+)$/gm)];
  assert.equal(life.length,1);
  const [mergeMs,recycleMs,reopenMs]=life[0].slice(1).map(x=>+x/1000);
  console.log(JSON.stringify({build,oldRows:16,rowsAfterReuse:17,mergeMs,recycleMs,reopenMs}));
  const cuts=[...log.matchAll(/RECYCLE_CRASH ([\w-]+) merged_at_open=(true|false) phase_at_open=(source|spare) rows=17$/gm)];
  assert.deepEqual(cuts.map(x=>x[1]),['verified','uncommitted','committed','removed','recreated','reuse-native']);
  for(const [,cut,merged,phase] of cuts){
    assert.equal(merged==='true',!['verified','uncommitted'].includes(cut));
    assert.equal(phase,['verified','uncommitted','committed'].includes(cut)?'source':'spare');
    console.log(JSON.stringify({build,cut,mergedAtOpen:merged==='true',phaseAtOpen:phase,rows:17}));
  }
}
