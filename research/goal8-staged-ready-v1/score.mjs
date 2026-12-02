import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  assert(log.includes('STAGED_CORRUPTION refused_before_socket=true'));
  assert(log.includes('STAGED_VISIBILITY pending=4 current=8 historical=3 fresh_ack=true'));
  for(const name of ['PlacementDrainCrash','ReceiptRollbackGuard','PristineHandoffGuard','PairReclaimResume']){
    assert(log.includes('--- PASS: TestResearch'+name));
  }
  const seen=[];
  let checkAppend=0, published, placed, recovered=false;
  for(const line of log.split('\n')){
    if(line.includes('LAB_RESTART_PHASE verify-append-for-ready '))checkAppend++;
    const m=line.match(/LAB_RESTART_PHASE (publish-services|place-pending) (\d+)$/);
    if(m){
      if(m[1]==='publish-services')published=Number(m[2]);
      else placed=Number(m[2]);
    }
    if(line.includes('BACKLOG_RECOVERED rows=8 markers=retired exact_replay=true history=true')) recovered=true;
    const r=line.match(/STAGED_RESTART arm=(full|staged|witness) rows=8 kill=SIGKILL bound_us=(\d+) ready_us=(\d+) fresh_ack_us=(\d+)$/);
    if(!r)continue;
    const [,arm,bound,ready,ack]=r;
    const [a,b,c]=[bound,ready,ack].map(Number);
    assert(recovered&&c>=b&&b>=a&&a>=placed&&placed>=published);
    assert.equal(checkAppend,arm==='full'?0:1);
    seen.push(arm);
    console.log(JSON.stringify({build,arm,boundMs:a/1000,readyMs:b/1000,freshAckMs:c/1000,
      readyToAckMs:(c-b)/1000,mandatoryPlacementMs:(placed-published)/1000}));
    checkAppend=0;published=undefined;placed=undefined;recovered=false;
  }
  assert.deepEqual(seen,['full','staged','staged','full','witness']);
}
