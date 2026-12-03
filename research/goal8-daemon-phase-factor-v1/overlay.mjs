import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_PHASE_FACTOR_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  const file='cmd/eventframed/research_daemon_contract_test.go';
  let source=readFileSync(file,'utf8');
  function one(from,to){
    assert.equal(source.split(from).length,2,from);
    source=source.replace(from,()=>to);
  }
  one('order:=[]string{"fast-wake-pair-flat-asof-boot","fast-wake-pair-flat-asof-reserve-boot","fast-wake-pair-flat-large-asof-boot","fast-wake-pair-flat-large-asof-reserve-boot"}',
    'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-boot","fast-wake-pair-flat-large-asof-phase01-boot","fast-wake-pair-flat-large-asof-phase10-boot","fast-wake-pair-flat-large-asof-phase11-boot"}');
  one('Offers:makeOffers(seed,"off")','Offers:makeOffers(seed,policy)');
  one('if op=="backup"&&policy=="off"{continue}','if op=="backup"{continue}');
  one('var out []daemonOffer\n for block',`var out []daemonOffer
 historyShift:=strings.Contains(policy,"phase10")||strings.Contains(policy,"phase11")
 otherShift:=strings.Contains(policy,"phase01")||strings.Contains(policy,"phase11")
 for block`);
  one(';at+=(seed%19+block*7+j*11)%17',';if otherShift{at+=(seed%19+block*7+j*11)%17}');
  one(';at+=(seed%23+block*13+j*5)%9',';if otherShift{at+=(seed%23+block*13+j*5)%9}');
  one('if burst{at=j/3*250+27','if !historyShift{at=j/3*250+3}else if burst{at=j/3*250+27');
  one('case "rotate":at=j*500+460+(seed%47+block*29+j*19)%79',
    'case "rotate":at=j*500+495;if otherShift{at=j*500+460+(seed%47+block*29+j*19)%79}');
  writeFileSync(file,source);
}
