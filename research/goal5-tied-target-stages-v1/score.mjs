import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export function phase(s){
  for(const [k,n] of [['Nomination','NominationN'],['Ranked','RankedN'],['Packed','PackedN']]){
    assert(Number.isSafeInteger(s[k])&&s[k]>=0&&s[k]<=s[n]);
  }
  assert(!s.Ranked||s.Nomination);
  assert(!s.Packed||s.Ranked);
  return !s.Nomination?'nomination':!s.Ranked?'rank':!s.Packed?'pack':'retained';
}

if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  const dir=process.argv[2]??'.',p='TIED_TARGET_STAGE ';
  const log=readFileSync(join(dir,'stages.txt'),'utf8');
  const controls=readFileSync(join(dir,'controls.txt'),'utf8');
  assert.match(controls,/--- PASS: TestLabRequestRepresentativeControls/);
  const guard=Object.fromEntries(controls.split('\n').filter(l=>l.startsWith('REP_CONTROL ')).map(l=>{
    const [,k,v]=l.split(' ');
    assert(['true','false'].includes(v));
    return [k,v==='true'];
  }));
  assert.equal(Object.keys(guard).length,7);
  const bench=readFileSync(join(dir,'bench.txt'),'utf8');
  const ns=[...bench.matchAll(/^BenchmarkLabRequestRepresentative-\d+\s+\d+\s+(\d+(?:\.\d+)?) ns\/op\s+(\d+) B\/op\s+(\d+) allocs\/op/gm)]
    .map(([,time,bytes,allocations])=>({time:Number(time),bytes:Number(bytes),allocations:Number(allocations)}));
  assert.equal(ns.length,3);
  assert.match(log,/--- PASS: TestLabTiedTargetStages/);
  const rows=log.split('\n').filter(l=>l.startsWith(p)).map(l=>JSON.parse(l.slice(p.length)));
  assert.equal(rows.length,8);
  const stages=rows.map((r,i)=>{
    assert.equal(r.Query,i);
    assert(r.VectorRank>=1&&r.VectorRank<=640&&Number.isFinite(r.TargetScore)&&Number.isFinite(r.Boundary));
    assert.equal(r.Candidate.Nomination,r.Stages.Nomination);
    assert.equal(r.Candidate.Ranked,r.Stages.Ranked);
    assert.equal(r.Candidate.PackedN,r.Stages.PackedN);
    return {...r,FirstLoss:phase(r.Stages),CandidateFirstLoss:phase(r.Candidate),BoundaryTie:r.TargetScore===r.Boundary};
  });
  console.log(JSON.stringify({stages,guard,bench:ns,
    wrongOnlyRefused:!guard['wrong-only']},null,2));
}
