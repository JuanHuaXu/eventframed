import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const modes=['serial','batch','prepared','both','both','prepared','batch','serial'];
const cuts=['verified','uncommitted','committed','removed','recreated','reuse-native'];
const p=(xs,q)=>xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*q)-1]/1000;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert.equal((log.match(/^PASS$/gm)??[]).length,2);
  assert(!/WARNING: DATA RACE/.test(log));
  assert.equal((log.match(/RECYCLE_MISSING_REPLACEMENT fail_closed=true source_still_present=true/g)??[]).length,2);
  const recovered=[...log.matchAll(/RECYCLE_CRASH ([\w-]+) merged_at_open=(true|false) phase_at_open=(source|spare) rows=17$/gm)];
  assert.deepEqual(recovered.map(x=>x[1]),[...cuts,...cuts]);
  const measurements=[...log.matchAll(/ARCHIVE_BATCH_TIMING (.+)$/gm)].map(x=>JSON.parse(x[1]));
  assert.deepEqual(measurements.map(x=>x.Mode),modes);
  for(const r of measurements){
    assert.equal(r.CaptureUS.length,16);
    assert.equal(r.LookupUS.length,40);
    assert.equal(r.Adopted,['prepared','both'].includes(r.Mode));
    assert(r.Adopted?r.PrepUS>0:r.PrepUS===0);
    const cycle=r.MergeUS+r.RecycleUS;
    console.log(JSON.stringify({build,mode:r.Mode,prepared:r.Adopted,
      prepMs:r.PrepUS/1000,mergeMs:r.MergeUS/1000,recycleMs:r.RecycleUS/1000,
      cycleMs:cycle/1000,withPrepMs:(cycle+r.PrepUS)/1000,
      captureTimely:r.CaptureUS.filter(n=>n<100000).length,lookupTimely:r.LookupUS.filter(n=>n<100000).length,
      captureP95Ms:p(r.CaptureUS,.95),lookupP95Ms:p(r.LookupUS,.95)}));
  }
}
