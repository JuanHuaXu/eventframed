import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {readPairs} from './score.mjs';

const dir=process.env.FIRST_CAPTURE_LOG_DIR??fileURLToPath(new URL('.',import.meta.url));
const raw=readFileSync(join(dir,'ordinary.txt'),'utf8');
const tag='SERIAL_TIMED_RESTART ';
function change(choose,alter){
  const lines=raw.split('\n');
  const i=lines.findIndex(l=>l.startsWith(tag)&&choose(JSON.parse(l.slice(tag.length))));
  assert.ok(i>=0);
  const row=JSON.parse(lines[i].slice(tag.length));
  alter(row);
  lines[i]=tag+JSON.stringify(row);
  return lines.join('\n');
}
test('reads eight fixed blocks with all three comparisons',()=>{
  const runs=readPairs(raw,false);
  assert.equal(runs.length,8);
  for(const r of runs){
    assert.deepEqual(Object.keys(r.pairs).sort(),['cross-off','cross-on','same-off']);
    assert.equal(r.pairs['same-off'].role0.width,r.pairs['same-off'].role1.width);
  }
});
test('rejects changed width in the same-policy control',()=>{
  assert.throws(()=>readPairs(change(r=>r.kind==='same-off',r=>{r.width=0;}),false),/schedule mismatch/);
});
test('rejects a phase from after the ACK',()=>{
  assert.throws(()=>readPairs(change(r=>r.kind==='cross-on',r=>{r.marks_ns[8]=r.ack_ns+1;}),false),/unordered phase clocks/);
});
test('rejects traces on untraced arms',()=>{
  assert.throws(()=>readPairs(change(r=>r.kind==='cross-off',r=>{r.marks_ns=[];}),false),/schedule mismatch/);
});
