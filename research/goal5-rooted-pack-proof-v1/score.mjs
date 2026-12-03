import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const labels=['clean','clean-retain','delay','stale','same-root','distinct-common-error','conflict','wrong-scope'];
const arms=['baseline','lexical','single','issuers','roots','veto'];
export function read(log){
  assert.match(log,/--- PASS: TestLabRootedProofBoundaries/);
  assert.match(log,/--- PASS: TestLabRootedProofScreen/);
  assert.match(log,/\nPASS\n/);
  const marker='ROOT_PROOF_COHORT ';
  const rows=log.split('\n').filter(l=>l.startsWith(marker)).map(l=>JSON.parse(l.slice(marker.length)));
  assert.equal(rows.length,16);
  for(const [i,r] of rows.entries()){
    assert.equal(r.Family,Math.floor(i/8));
    assert.equal(r.Stratum,labels[i%8]);
    assert(Number.isSafeInteger(r.Acquired)&&Number.isSafeInteger(r.Verified));
    assert(r.Acquired>=r.Verified&&r.Verified>=0);
    assert.equal(Object.keys(r.Arms).length,arms.length);
    for(const arm of arms){
      const c=r.Arms[arm];
      for(const k of ['Hits','Harmed','Recovered','Promotions'])assert(Number.isSafeInteger(c[k])&&c[k]>=0&&c[k]<=48);
      assert.equal(c.Hits,r.Arms.baseline.Hits+c.Recovered-c.Harmed);
      assert(c.Promotions>=c.Recovered+c.Harmed);
    }
  }
  return rows;
}
if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  const dir=process.argv[2]??'.';
  const log=k=>readFileSync(join(dir,k+'.txt'),'utf8');
  const rows=read(log('ordinary'));
  assert.deepEqual(read(log('race')),rows);
  const totals=Object.fromEntries(arms.map(arm=>[arm,Object.fromEntries(
    ['Hits','Harmed','Recovered','Promotions'].map(k=>[k,rows.reduce((n,r)=>n+r.Arms[arm][k],0)]))]));
  const pass=Object.fromEntries(arms.map(arm=>[arm,totals[arm].Harmed===0&&totals[arm].Recovered>0]));
  const sample=[...log('bench').matchAll(/^BenchmarkLabRootedProof(WithAcquisition)?-\d+\s+\d+\s+(\d+(?:\.\d+)?) ns\/op\s+(\d+) B\/op\s+(\d+) allocs\/op/gm)]
    .map(([,mode,time,bytes,allocs])=>({mode:mode?'simulated-acquisition':'pre-acquired',time:+time,bytes:+bytes,allocs:+allocs}));
  assert.equal(sample.length,6);
  console.log(JSON.stringify({rows,totals,pass,sample,
    acquired:rows.reduce((n,r)=>n+r.Acquired,0),verified:rows.reduce((n,r)=>n+r.Verified,0)},null,2));
}
