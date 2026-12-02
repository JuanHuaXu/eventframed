import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2];
const serving=[];
let parser=readFileSync(new URL('../goal8-twelve-slot-headroom-v1/failure-score.mjs',import.meta.url),'utf8');
for(const [a,b] of [
  ['(eight|twelve)-','(control|prune)-'],
  ["['eight','twelve','twelve','eight']","['control','prune','prune','control']"],
  ['    if(!row)continue;',`    if(!row)continue;
    if(line.trim().startsWith('{')&&line.includes('"msg":"segmented audit shutdown"')){
      const x=JSON.parse(line.trim());
      row.audits={accepted:x.accepted,completed:x.completed,failed:x.failed,largest:x.largest_image_rows,images:x.images};
    }`],
  ['      if(run.First){',`      if(run.First){
        assert.equal(run.First.Capture.length,96);
        assert.equal(run.Resumed.Capture.length,160);
        assert.equal(run.Resumed.Recall.length,400);
        for(const w of [run.First,run.Resumed]){
          const a=w.Capture.filter(c=>c.Ack).length;
          assert(a===w.Retired&&a===w.Replayed);
          assert(w.Recall.every(c=>c.Status!==200||c.Valid));
          assert(w.TerminalSizes.length<=20);
          assert(w.TerminalSizes.every(n=>n>=1&&n<=16));
        }`],
]){
  assert.equal(parser.split(a).length,2,a);
  parser=parser.replace(a,b);
}
async function capture(code){
  const old=console.log, rows=[];
  try{
    console.log=s=>rows.push(JSON.parse(s));
    await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }finally{console.log=old;}
  return rows;
}
serving.push(...await capture(parser));
assert.equal(serving.length,8);
for(const r of serving){
  assert(r.outcome==='completed'&&r.recovered===8&&r.killedWith===8&&r.peakImages<=20);
  assert(r.audits.completed===r.audits.accepted&&r.audits.failed===0);
  assert(r.audits.largest<=16&&r.audits.images<=20);
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(dir,build+'.txt'),'utf8');
  assert(!log.includes('WARNING: DATA RACE'));
  assert(log.includes('IMAGE_CUTOFF_PARITY strict=true ties=true replacement=true incomplete_search=true'));
  for(const name of ['ImageCutoffParity','FullBacklogRestart','RequiredRaggedCrash','EightReclaimCrash','LiveEightGate']){
    assert(log.includes('--- PASS: TestResearch'+name),build+': '+name);
  }
}

const measurement=readFileSync(new URL('../goal8-recall-offer-trace-v1/score.mjs',import.meta.url),'utf8');
let trace=measurement.slice(measurement.indexOf('const sum='));
const replacements=[
  ['    tail80:t.length,','    skippedImages:sum(rows.map(x=>x.skips)), offersSkipping:rows.filter(x=>x.skips>0).length,\n    frozenP50Ms:quantile(rows.map(x=>x.search.frozen),.5),frozenP99Ms:quantile(rows.map(x=>x.search.frozen),.99),\n    decodeP50Ms:quantile(rows.map(x=>x.nativeSearch.search_decode),.5),tail80:t.length,'],
  ['dominant:largest(phase),','skips:p(\'future_images_skipped\'),dominant:largest(phase),'],
  ['    const first=wave(First,\'first\',joined),resumed=wave(Resumed,\'resumed\',joined);',`    const first=wave(First,'first',joined),resumed=wave(Resumed,'resumed',joined);
    if(r.arm==='control')assert(first.all.skippedImages+resumed.all.skippedImages===0);`],
];
for(const [a,b] of replacements){
  assert.equal(trace.split(a).length,2,a);
  trace=trace.replace(a,b);
}
const prelude='import assert from "node:assert/strict";\nimport {readFileSync} from "node:fs";\nimport {join} from "node:path";\n'+
  'const dir=process.argv[2],serving='+JSON.stringify(serving)+';\n';
await import('data:text/javascript;base64,'+Buffer.from(prelude+trace).toString('base64'));
