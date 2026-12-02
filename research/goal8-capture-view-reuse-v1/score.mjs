import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const arms="['control','reuse','reuse','control']";
async function score(path,old){
  let code=readFileSync(new URL(path,import.meta.url),'utf8');
  assert.equal(code.split(old).length,2);
  code=code.replace(old,arms);
  const rows=[], log=console.log;
  try{
    console.log=x=>rows.push(JSON.parse(x));
    await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }finally{console.log=log;}
  return rows;
}
const serving=await score('../goal8-resumed-load-v1/score.mjs',"['staged','ragged','ragged','staged']");
const timings=await score('../goal8-pipeline-attribution-v1/score.mjs',"['control','pipeline','pipeline','control']");
assert.equal(serving.length,timings.length);
let offset=0;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  for(const name of ['CaptureViewReuse','SealPipelineGuard'])assert(log.includes('--- PASS: TestResearch'+name));
  let before=0,after=0;
  for(const line of log.split('\n')){
    if(line.trim()==='LAB_CAPTURE_VIEW_REUSE before')before++;
    if(line.trim()==='LAB_CAPTURE_VIEW_REUSE after')after++;
    if(!line.includes('RESUMED_MIXED_LOAD '))continue;
    const row=serving[offset], time=timings[offset++];
    assert.equal(row.build,build);
    assert.equal(row.arm,time.arm);
    if(row.arm==='control')assert.equal(before+after,0);
    console.log(JSON.stringify({...row, reuse:{before,after}, timing:{first:time.first,resumed:time.resumed}}));
    before=after=0;
  }
  assert.equal(before+after,0);
}
assert.equal(offset,8);
