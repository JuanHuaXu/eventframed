import assert from 'node:assert/strict';
export {seeds,prefill,tick} from '../goal8-daemon-writer-owner-v1/schedule.mjs';
export const suffix=['large-asof-phase00-boot','large-asof-phase00-dwell-boot',
  'large-asof-phase11-boot','large-asof-phase11-dwell-boot'];
export const measureKey='dwell';
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const foreground=['capture','recall','audit'];
// Use names keyed to the policy being compared, not trace state.
export const names=['aligned','alignedDwell','shifted','shiftedDwell'];

export function measure(r,k){
  assert.ok(r.Offers.every(o=>!o.Probe),'unexpected serving trace');
  assert.ok(!r.NativeBefore.CapturePhases.Rows?.length&&!r.NativeBefore.Ownership.Rows?.length);
  const {Groups,Windows,WindowNS}=r.NativeBefore.Dwell;
  assert.ok(Groups.length===5&&Groups.every(nn)&&Groups[0]===0&&nn(Windows)&&nn(WindowNS));
  const groupCount=sum(Groups),rows=sum(Groups.map((n,i)=>n*i));
  assert.equal(rows,960,'timed Capture groups did not account for every durable row');
  assert.ok(groupCount>=240&&groupCount<=960&&Windows<=groupCount);
  if(k%2===0)assert.ok(Windows===0&&WindowNS===0);
  else assert.ok(Windows>0&&WindowNS>0,'aggregation path not exercised');
  return {groups:groupCount,groupSizes:Groups,rows,windows:Windows,windowNS:WindowNS,
    meanGroup:rows/groupCount};
}

export function compare(control,dwell){
  const serving=Object.fromEntries(foreground.map(op=>[op,dwell.service[op].late<=control.service[op].late
    &&dwell.service[op].p99NS<=(op==='audit'?.95:1.05)*control.service[op].p99NS]));
  const grouping=dwell.dwell.groups<=.9*control.dwell.groups;
  const worker=dwell.worker.failed===0&&dwell.worker.timely>=.95*control.worker.timely;
  const restart=dwell.freshNS<=1.05*control.freshNS;
  return {serving,grouping,worker,restart,
    relative:grouping&&worker&&restart&&Object.values(serving).every(Boolean),
    absolute:dwell.freshNS<=1e8&&foreground.every(op=>dwell.service[op].late===0)};
}
export function summarize(waves){
  const gates=Object.fromEntries(Object.entries(waves).map(([seed,w])=>[seed,{
    aligned:compare(w.aligned,w.alignedDwell),shifted:compare(w.shifted,w.shiftedDwell)
  }]));
  return {gates,repeatable:Object.fromEntries(['aligned','shifted'].map(k=>[k,Object.values(gates).every(g=>g[k].relative)]))};
}
