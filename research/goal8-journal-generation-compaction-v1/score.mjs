import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const output={};
for(const label of ['control','control-race']){
  const log=readFileSync(join(dir,label+'.txt'),'utf8');
  assert.doesNotMatch(log,/DATA RACE/);
  for(const test of ['TestResearchCompactPressure/control','TestResearchCompactPressure/compact',
    'TestResearchCompactArchiveLease','TestResearchCompactWriterProgress','TestResearchLocalCompactedPair',
    'TestResearchCompactArchiveIsolation/hard-links-share-mutations','TestResearchCompactArchiveIsolation/cloned-archive-isolated',
    'TestResearchCompactProcessCuts/compact-before-authority',
    'TestResearchCompactProcessCuts/compact-after-authority']){
    assert.ok(log.includes('--- PASS: '+test+' ('),test);
  }
  const tag='COMPACT_TRIAL ';
  const rows=log.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  assert.deepEqual(rows.map(r=>r.mode),['control','compact']);
  for(const r of rows){
    const on=r.mode==='compact';
    assert.deepEqual(r.offers.map(o=>o.rotation),[8,16,24,32,40]);
    assert.deepEqual(r.offers.map(o=>o.status),['sealed','sealed','sealed',on?'sealed':'budget',on?'sealed':'budget']);
    assert.equal(r.restored,on?5:3);
    assert.equal(r.live_frozen,on?10:40);
    assert.equal(r.root_parts,r.live_frozen+1);
    assert.equal(r.max_frozen_before_merge,on?13:40);
    assert.equal(r.reclaimed,on?40:0);
    assert.equal(r.retained_part_names,on?30:48);
    assert.equal((r.merges??[]).length,on?10:0);
    assert.ok(r.writer_count>0&&r.writer_p99_ns>0);
    for(const o of r.offers)assert.ok(o.acks>=0&&o.acks<=r.writer_count);
    for(const c of r.merges??[]){
      assert.equal(c.Inputs,4);
      assert.ok(c.Rows>=4&&c.Build>0&&c.Publish>0);
    }
  }
  output[label]=rows;
}
console.log(JSON.stringify(output,null,2));
