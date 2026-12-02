import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const source=new URL('../goal8-twelve-slot-headroom-v1/failure-score.mjs',import.meta.url);
let code=readFileSync(source,'utf8');
for(const [a,b] of [
  ['(eight|twelve)-','(control|required)-'],
  ["['eight','twelve','twelve','eight']","['control','required','required','control']"],
  ["    if(!row)continue;",`    if(!row)continue;
    const layout=line.match(/LAB_REQUIRED_LAYOUT frozen=\\[(.*?)\\] hot=(\\d+) pair=(true|false) enabled=(true|false)$/);
    if(layout){
      const frozen=layout[1].split(' ').filter(Boolean).map(Number), hot=+layout[2];
      assert(frozen.length===19&&hot>=1&&hot<=16);
      assert(frozen.every(n=>n>=1&&n<=16));
      const pair=frozen.filter(n=>n>=2).slice(0,2);
      const legal=pair.length===2&&pair[0]+pair[1]<=16;
      assert.equal(legal,layout[3]==='true');
      assert.equal(row.arm==='required',layout[4]==='true');
      (row.layouts??=[]).push({frozen,hot,totalRows:frozen.reduce((n,m)=>n+m,hot),pair:legal?pair:null});
    }
    const merged=line.match(/LAB_REQUIRED_RAGGED (\\d+) (\\d+)$/);
    if(merged){
      assert.equal(row.arm,'required');
      const pair=[+merged[1],+merged[2]];
      assert(pair[0]>=2&&pair[1]>=pair[0]&&pair[0]+pair[1]<=16);
      assert.deepEqual(row.layouts?.at(-1)?.pair,pair);
      (row.requiredMerges??=[]).push(pair);
    }
    if(line.trim().startsWith('{')&&line.includes('"msg":"segmented audit shutdown"')){
      const x=JSON.parse(line.trim());
      row.audits={accepted:x.accepted,completed:x.completed,failed:x.failed,largestImageRows:x.largest_image_rows,images:x.images};
    }`],
  ['      if(run.First){',`      if(run.First){
        assert.equal(run.First.Capture.length,96);
        assert.equal(run.Resumed.Capture.length,160);
        for(const wave of [run.First,run.Resumed]){
          assert.equal(wave.Recall.length,400);
          assert(wave.Recall.every(x=>x.Status!==200||x.Valid));
          const a=wave.Capture.filter(x=>x.Ack).length;
          assert.equal(wave.Retired,a);
          assert.equal(wave.Replayed,a);
          assert(wave.TerminalSizes.every(n=>n>=1&&n<=16));
          assert(wave.TerminalSizes.length<=20);
        }`],
  ['  for(const r of rows)console.log(JSON.stringify(r));',`  for(const r of rows){
    assert.equal(r.killedWith,8);
    assert(r.peakImages<=20);
    if(r.outcome==='completed'){
      assert.equal(r.recovered,8);
      assert.equal(r.audits.completed,r.audits.accepted);
      assert.equal(r.audits.failed,0);
    }
    console.log(JSON.stringify(r));
  }`],
]){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,b);
}
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(!log.includes('WARNING: DATA RACE'));
  for(const phase of ['before','during','after'])assert(log.includes('REQUIRED_RAGGED_CRASH phase='+phase+' SIGKILL'));
  assert.equal([...log.matchAll(/REQUIRED_RAGGED_EXACT rows=7 hot=unchanged/g)].length,3);
  for(const name of ['IdleRaggedCrash','RequiredRaggedCrash','PlacementDrainCrash','ReceiptRollbackGuard','PairReclaimResume','PristineHandoffGuard','SealPipelineGuard','CaptureViewReuse','CaptureBindNotify']){
    assert(log.includes('--- PASS: TestResearch'+name),build+': '+name);
  }
}
