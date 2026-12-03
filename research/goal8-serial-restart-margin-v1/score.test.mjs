import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {scoreRows,summarize} from './score.mjs';

const dir=process.env.RESTART_MARGIN_LOG_DIR??fileURLToPath(new URL('.',import.meta.url));
const ordinary=readFileSync(join(dir,'ordinary.txt'),'utf8');
const race=readFileSync(join(dir,'race.txt'),'utf8');
const tag='SERIAL_TIMED_RESTART ';
function alter(change){
  const rows=ordinary.split('\n');
  const i=rows.findIndex(l=>l.startsWith(tag));
  const r=JSON.parse(rows[i].slice(tag.length));
  change(r);
  rows[i]=tag+JSON.stringify(r);
  return rows.join('\n');
}
test('uses the fixed launch blocks and excludes race timing from gates',()=>{
  const a=scoreRows(ordinary,false);
  const b=scoreRows(race,true);
  assert.equal(a.length,16);
  assert.equal(b.length,2);
  const s=summarize(a,b);
  assert.deepEqual(s.gates,summarize(a,[]).gates);
  const rank=s.gates.worstRatioByBlock.slice().sort((x,y)=>x-y);
  assert.equal(s.gates.upperMedianWorstRatio,rank[6]);
  assert.equal(s.gates.upperCoverage,247/256);
});
test('rejects a changed launch order',()=>{
  assert.throws(()=>scoreRows(alter(r=>{r.width=1-r.width;}),false),/launch order/);
});
test('rejects a forged restart timestamp',()=>{
  assert.throws(()=>scoreRows(alter(r=>{r.ack_ns=r.open_ns-1;}),false),/invalid Open-to-ACK clocks/);
});
test('rejects an incorrect recovered archive state',()=>{
  assert.throws(()=>scoreRows(alter(r=>{r.archive_restored=!r.archive_restored;}),false),/wrong publication state/);
});
