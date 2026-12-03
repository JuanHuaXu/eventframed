import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const clock=process.env.EF_CHECKPOINT_RESERVE_CLOCK;
assert.ok(clock==='aligned'||clock==='shifted');
if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_CHECKPOINT_RESERVE_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  const file='cmd/eventframed/research_daemon_contract_test.go';
  let source=readFileSync(file,'utf8');
  function one(from,to){
    assert.equal(source.split(from).length,2,from);
    source=source.replace(from,()=>to);
  }
  const original='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-boot","fast-wake-pair-flat-large-asof-phase01-boot","fast-wake-pair-flat-large-asof-phase10-boot","fast-wake-pair-flat-large-asof-phase11-boot"}';
  const phase=clock==='aligned'?'phase00':'phase11';
  const names=['boot','reserve-boot','checkpoint-boot','checkpoint-reserve-boot'].map(x=>
    JSON.stringify('fast-wake-pair-flat-large-asof-'+phase+'-'+x));
  one(original,`order:=[]string{${names.join(',')}}`);
  one('[]int{672804213,91815542}','[]int{87618181,41927788}');
  writeFileSync(file,source);
}
