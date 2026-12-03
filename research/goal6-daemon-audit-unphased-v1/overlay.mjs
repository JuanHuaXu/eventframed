import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  const source=readFileSync(file,'utf8');
  writeFileSync(file,source+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_AUDIT_UNPHASED_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  const file='cmd/eventframed/research_daemon_contract_test.go';
  let source=readFileSync(file,'utf8');
  function one(from,to){
    assert.equal(source.split(from).length,2,from);
    source=source.replace(from,()=>to);
  }
  one('[]int{208593690,1469792172}','[]int{672804213,91815542}');
  one('case "capture":\n     at=j*25;if burst{at=j/4*100+j%4*2}',
    'case "capture":\n     at=j*25;if burst{at=j/4*100+j%4*2};at+=(seed%19+block*7+j*11)%17');
  one('case "recall":\n     at=j*10+1;if burst{at=j/10*100+j%10*2+1}',
    'case "recall":\n     at=j*10+1;if burst{at=j/10*100+j%10*2+1};at+=(seed%23+block*13+j*5)%9');
  one('case "audit":at=j/3*250+3',`case "audit":
     if burst{at=j/3*250+27+(seed%61+block*19+j/3*11)%61+j%3*6
     }else{at=j*83+(seed%43+block*23+j*17)%43}`);
  one('case "rotate":at=j*500+495','case "rotate":at=j*500+460+(seed%47+block*29+j*19)%79');
  writeFileSync(file,source);
}
