import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const dir=process.argv[2]??'.';
const log=k=>readFileSync(join(dir,k),'utf8');
const plan=log('plan.txt');
const manifest=JSON.parse(log('frozen.json'));
assert.equal(createHash('sha256').update(plan).digest('hex'),manifest.planSha256);
assert.equal(plan.match(/^CIVIL_ARCHIVE_SHA256 ([a-f0-9]{64})$/m)?.[1],manifest.archiveSha256);
assert.match(log('scope-race.txt'),/--- PASS: TestLabCivilScope/);
const rows=plan.split('\n').filter(s=>s.startsWith('CIVIL_PLAN ')).map(s=>JSON.parse(s.slice(11)));
const labels=JSON.parse(log('labels.json'));
assert.equal(rows.length,1152);
assert.equal(labels.length,rows.length);
assert.equal(manifest.offers,rows.length);
const totals={};
for(const k of ['Stock','Lexical','Guarded','Direct'])totals[k]={correct:0,recovered:0,harmed:0};
const result={manifest,totals,alternates:0,contrastUsed:0,swapped:0,neitherCandidateCorrect:0,
  outcomeDiffersFromArchive:[],processNS:[],byYear:{}};
const ids=new Set();
for(const [i,r] of rows.entries()){
  const l=labels[i],key=r.Zone+'/'+r.Unix;
  assert(!ids.has(key));
  ids.add(key);
  assert.equal(r.Zone,l.Zone);
  assert.equal(r.Unix,l.Unix);
  assert.equal(r.Primary,r.Stock);
  assert.equal(r.HasAlternate,r.Primary!==r.Alternate);
  assert(!r.Swapped||r.Guarded===r.Alternate&&r.Direct===r.Guarded&&r.ContrastUsed);
  assert(r.Swapped||r.Guarded===r.Stock);
  assert(Number.isSafeInteger(l.ProcessNS)&&l.ProcessNS>0);
  result.processNS.push(l.ProcessNS);
  result.alternates+=Number(r.HasAlternate);
  result.contrastUsed+=Number(r.ContrastUsed);
  result.swapped+=Number(r.Swapped);
  result.neitherCandidateCorrect+=Number(l.Offset!==r.Primary&&l.Offset!==r.Alternate);
  if(l.Offset!==r.Direct)result.outcomeDiffersFromArchive.push({Zone:r.Zone,Unix:r.Unix,host:l.Offset,archive:r.Direct});
  const year=new Date(r.Unix*1000).getUTCFullYear();
  const yy=result.byYear[year]??={offers:0,guarded:0,stock:0,direct:0};
  yy.offers++;
  yy.guarded+=Number(r.Guarded===l.Offset);
  yy.stock+=Number(r.Stock===l.Offset);
  yy.direct+=Number(r.Direct===l.Offset);
  for(const k of Object.keys(totals)){
    const correct=r[k]===l.Offset,prior=r.Stock===l.Offset,t=totals[k];
    t.correct+=Number(correct);
    t.recovered+=Number(correct&&!prior);
    t.harmed+=Number(!correct&&prior);
  }
}
const times=result.processNS.sort((a,b)=>a-b);
result.labelProcessMedianNS=times[Math.floor(times.length/2)];
delete result.processNS;
result.bench=[...log('bench.txt').matchAll(/^BenchmarkLabCivilContrast\/([a-z-]+)-\d+\s+\d+\s+(\d+(?:\.\d+)?) ns\/op\s+(\d+) B\/op\s+(\d+) allocs\/op/gm)]
  .map(([,mode,time,bytes,allocs])=>({mode,time:+time,bytes:+bytes,allocs:+allocs}));
assert.equal(result.bench.length,9);
console.log(JSON.stringify(result,null,2));
