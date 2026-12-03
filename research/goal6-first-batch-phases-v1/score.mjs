import assert from 'node:assert/strict';
import {existsSync, readFileSync, realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const ns = 1e6;
const integer = n => Number.isSafeInteger(n) && n >= 0;
const sum = a => a.reduce((x,y) => x+y,0);
function p95ms(samples) {
  return samples.length ? Math.round([...samples].sort((a,b)=>a-b)[Math.ceil(samples.length*.95)-1]/1000)/1000 : null;
}

export function auditBurst(row, ready) {
  assert([0,8].includes(row.Refused));
  assert([0,1].includes(row.Expired));
  assert([0,1].includes(row.Wakes));
  assert.equal(row.Reconciled,0);
  const times = row.AppliedNS ?? [];
  assert.equal(row.Refused+row.Expired+times.length,8);
  assert(times.every((t,i) => integer(t) && (!i || t >= times[i-1])));
  assert(Number.isSafeInteger(row.DelayMS) && row.DelayMS >= -1);
  const headApplied = !row.Refused && !row.Expired;
  if (headApplied) assert(row.DelayMS >= 0 && times[0] >= row.DelayMS*ns);
  if (ready) {
    assert.equal(row.DelayMS,0);
    assert.equal(row.Wakes+row.DeferredNS,0);
  }
  const phases = {};
  for (const k of ['QueueNS','BookNS','ApplyNS','SealNS','AttachNS','NoteNS','DeferredNS','ReceiptNS','PrepareNS','WriterWaitNS','WriterHoldNS']) {
    assert(integer(row[k]));
    phases[k] = row[k];
  }
  assert(phases.PrepareNS+phases.WriterWaitNS+phases.WriterHoldNS<=phases.ApplyNS);
  return {headApplied:Number(headApplied), timely:times.filter(t=>t<=20*ns).length,
    expired:row.Expired, refused:row.Refused, phases, times};
}

function route(route,n) {
  assert.equal(route.Rows.length,n);
  const seen = [];
  for (const r of route.Rows) {
    assert(integer(r.Wait) && integer(r.Call));
    assert.equal(r.Refused,r.Call===0);
    if (r.Refused) assert(r.Wait===0 && !r.Stale);
    if (!r.Refused&&!r.Stale) seen.push(r.Wait+r.Call);
  }
  return {timely:seen.filter(t=>t<=100*ns).length, p95:p95ms(seen),
    refused:route.Rows.filter(r=>r.Refused).length, stale:route.Rows.filter(r=>r.Stale).length};
}

function summarize(log, build) {
  assert.match(log,/\nPASS\n/);
  for (const test of ['SourceDelay','SourceWake','HandoffCuts','HandoffIntegrity','DispositionFIFO',
    'DispositionRevocation','DispositionReceiptFirst']) assert(log.includes('--- PASS: TestLabAudit'+test+' ('));
  const prefix = 'FIRST_BATCH_PHASE_WAVE ';
  const rows = log.split('\n').filter(s=>s.startsWith(prefix)).map(s=>JSON.parse(s.slice(prefix.length)));
  assert.equal(rows.length,12);
  const order = ['same','early','in-load','early','in-load','same',
    'in-load','same','early','in-load','early','same'];
  const waves = rows.map((r,i) => {
    const arm = order[i];
    assert.equal(r.Arm,arm);
    assert.equal(r.Round,Math.floor(i/3));
    assert.equal(r.Audit.length,12);
    const bursts = r.Audit.map(b=>auditBurst(b,true));
    const times = bursts.flatMap(b=>b.times);
    assert.equal(times.length,r.Applied);
    assert.equal(r.Replayed,r.Applied);
    const audit = {timely:sum(bursts.map(b=>b.timely)), applied:r.Applied,
      headApplied:sum(bursts.map(b=>b.headApplied)), expired:sum(bursts.map(b=>b.expired)),
      refused:sum(bursts.map(b=>b.refused)), p95:p95ms(times)};
    const capture = route(r.Capture,40), recall = route(r.Recall,100);
    assert.equal(capture.stale,0);
    assert(integer(r.UniqueJournals)&&r.UniqueJournals<=100-recall.refused-recall.stale);
    const accepted = bursts.filter(b=>!b.refused);
    const phases = Object.fromEntries(Object.keys(bursts[0].phases).map(k=>[k,p95ms(accepted.map(b=>b.phases[k]))]));
    const first = bursts[0];
    const firstBurst = {timely:first.timely, refused:first.refused, applied:first.times.length,
      p95:p95ms(first.times), phases:Object.fromEntries(Object.entries(first.phases).map(([k,v])=>[k,p95ms([v])]))};
    const misses = bursts.map((b,i)=>({i, timely:b.timely, applied:b.times.length,
      p95:p95ms(b.times), writerWait:p95ms([b.phases.WriterWaitNS])})).filter(b=>b.timely!==8);
    return {build, arm, round:r.Round, capture, recall, audit, phases, firstBurst, misses,
      pass:capture.timely===40&&recall.timely>=99&&audit.timely===96};
  });
  return waves;
}

if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))) {
  const dir = process.argv[2] ?? '.';
  const waves = ['ordinary','race'].flatMap(build=>{
    const p = join(dir,build+'.txt');
    const log = existsSync(p) ? readFileSync(p,'utf8') : gunzipSync(readFileSync(p+'.gz')).toString();
    return summarize(log,build);
  });
  console.log(JSON.stringify({waves},null,2));
}
