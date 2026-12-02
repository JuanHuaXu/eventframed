import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const previous=new URL('../goal8-capture-view-reuse-v1/score.mjs',import.meta.url);
let code=readFileSync(previous,'utf8');
for(const [a,b] of [
  ['import.meta.url',JSON.stringify(previous.href)],
  ["['control','reuse','reuse','control']","['control','notify','notify','control']"],
  ["['CaptureViewReuse','SealPipelineGuard']","['CaptureViewReuse','SealPipelineGuard','CaptureBindNotify']"],
  ['let before=0,after=0;','let before=0,after=0,notify=0;'],
  ["    if(!line.includes('RESUMED_MIXED_LOAD '))continue;","    if(line.trim()==='LAB_CAPTURE_VIEW_REUSE notify')notify++;\n    if(!line.includes('RESUMED_MIXED_LOAD '))continue;"],
  ["if(row.arm==='control')assert.equal(before+after,0);","if(row.arm==='control')assert.equal(notify,0);"],
  ['reuse:{before,after}','reuse:{before,after,notify}'],
  ['before=after=0;','before=after=notify=0;'],
  ['assert.equal(before+after,0);','assert.equal(before+after+notify,0);'],
]){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,b);
}
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
