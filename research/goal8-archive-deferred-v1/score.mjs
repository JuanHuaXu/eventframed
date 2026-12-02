import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

await import('../goal8-archive-staged-ready-v1/score.mjs');
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  const runs=[...log.matchAll(/ARCHIVE_CRASH_RESTART (.+)$/gm)].map(x=>JSON.parse(x[1]));
  for(const r of runs){
    if(r.Mode==='cutoffStaged'){
      assert(['ack','idle'].includes(r.DeferredBy));
      console.log(JSON.stringify({build,trigger:r.DeferredBy,mode:r.Mode,
        firstAckAfterReadyMs:(r.ExitToFirstAckUS-r.ExitToReadyUS)/1000,cleanupMs:r.DeferredUS/1000}));
    }else assert.equal(r.DeferredBy,'');
  }
  const cuts=[...log.matchAll(/DEFERRED_DOUBLE_CRASH ([\w-]+) recovered=(\d+) next_ack=(\d+)$/gm)];
  assert.deepEqual(cuts.map(x=>x[1]),['removed','verified-spare','committed-spare']);
  for(const [,cut,n,next] of cuts){
    const expected=cut==='verified-spare'?25:24;
    assert.equal(+n,expected);
    assert.equal(+next,expected+1);
    console.log(JSON.stringify({build,cut,recovered:+n,nextAck:+next}));
  }
  const idle=[...log.matchAll(/DEFERRED_IDLE grace_us=(\d+) start_lag_us=(\d+) work_us=(\d+)$/gm)];
  assert.equal(idle.length,1);
  const [grace,lag,work]=idle[0].slice(1).map(Number);
  assert.equal(grace,25000);
  assert(work>0);
  assert(log.includes('DEFERRED_FAILURE fail_closed=true retained=24'));
  console.log(JSON.stringify({build,kind:'idle-and-failure',idleGraceMs:grace/1000,
    idleUnlinkLagMs:lag/1000,workMs:work/1000,failureRetained:24}));
}
