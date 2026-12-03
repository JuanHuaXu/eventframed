import assert from 'node:assert/strict';
import test from 'node:test';

process.argv[4]='aligned';
const {effect,compare,seeds,tick,checkpoint}=await import('./schedule.mjs');
test('matched policies use the same offer clock',()=>{
  for(const seed of seeds)for(let b=0;b<4;b++)for(const [op,count] of Object.entries({
    capture:240,recall:600,audit:72,rotate:10
  }))for(let j=0;j<count;j++){
    assert.ok([0,1,2,3].every(k=>tick(seed,b,j,op,k)===tick(seed,b,j,op,0)));
    assert.ok(tick(seed,b,j,op)>=0&&tick(seed,b,j,op)<6000);
  }
  assert.deepEqual([0,1,2,3].map(checkpoint),[false,false,true,true]);
});
test('interaction is not inferred from the two single-arm changes',()=>{
  assert.deepEqual(effect({control:60,reserve:103,checkpoint:56,combined:85},x=>x),{
    reserveWithoutCheckpoint:43,reserveWithCheckpoint:29,checkpointWithoutReserve:-4,
    checkpointWithReserve:-18,interaction:-14
  });
});
test('a timely restart cannot erase a serving miss or a cutoff mismatch',()=>{
  const op={p99NS:5e6,late:0};
  const a={maintenance:{snapshot:{runtime_version:100},fromOfferNS:10e6},freshNS:110e6,
    service:{capture:{...op},recall:{...op},audit:{...op}},
    worker:{timely:55,failed:0,cohorts:{earlier:{Timely:50},ordinary:{Timely:5}}}};
  const b=structuredClone(a);
  b.freshNS=65e6;b.worker.timely=85;b.worker.cohorts.earlier.Timely=80;
  assert.equal(compare(a,b).passes,true);
  b.service.audit.late=1;
  assert.equal(compare(a,b).passes,false);
  b.service.audit.late=0;b.maintenance.snapshot.runtime_version++;
  assert.equal(compare(a,b).passes,false);
});
