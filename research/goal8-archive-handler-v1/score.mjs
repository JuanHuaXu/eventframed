import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const ok=[...log.matchAll(/ARCHIVE_HANDLER normal packed=(\d+) exit_ready_us=(\d+) first_ack_us=(\d+)$/gm)];
  const fail=[...log.matchAll(/ARCHIVE_HANDLER failure fenced=3 replay=25 next=26 exit_ready_us=(\d+) first_ack_us=(\d+)$/gm)];
  assert.equal(ok.length,1);
  assert.equal(fail.length,1);
  const [,packed,ready,ack]=ok[0].map(Number);
  const [,failReady,failAck]=fail[0].map(Number);
  assert(packed>0&&ack>=ready&&ready>0);
  assert(failAck>=failReady&&failReady>0);
  console.log(JSON.stringify({build,case:'normal',packed,readyMs:ready/1000,ackMs:ack/1000}));
  console.log(JSON.stringify({build,case:'fault',fencedRoutes:3,replay:25,next:26,readyMs:failReady/1000,ackMs:failAck/1000}));
}
