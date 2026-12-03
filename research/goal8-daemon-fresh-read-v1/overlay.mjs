import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_FRESH_READ_STUDY;
function edit(file,patch){
  let source=readFileSync(file,'utf8');
  patch((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2];
  copyFileSync(join(here,'fresh.go.txt'),join(base,'fixed.go.txt'));
  const overlay=join(base,'overlay.mjs');
  writeFileSync(overlay,readFileSync(overlay,'utf8')+`
if(process.argv[2]==='apply')await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
`);
  // The previous study's scorer is covered by its immutable archive.
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{672804213,91815542}','[]int{84726019,90368130}');
  });
  edit('internal/store/libravdbstore/research_daemon_delta_oracle.go',one=>{
    one('cached,_,_,used,err:=s.ResearchFixedRead(ctx,tenant,q,asOf,k)',`cached,g,d,used,err:=s.ResearchFixedRead(ctx,tenant,q,asOf,k)
     ordinary,current,_,snapshotErr:=s.ResearchReadDaemonGraphPair(ctx,tenant)
     beforeGraph,beforeErr:=json.Marshal(g)
     controlGraph,controlErr:=json.Marshal(ordinary)
     if snapshotErr!=nil||beforeErr!=nil||controlErr!=nil||d!=current||string(beforeGraph)!=string(controlGraph){
      return nil,fmt.Errorf("fixed decision state disagrees with authoritative graph pair: %v",snapshotErr)
     }`);
    const prepare='var emptyWitness,backfillWitness model.Snapshot';
    one(prepare,prepare+`
 if fixedReadEnabled{
  if err:=s.researchCheckFreshReadEpoch(ctx,tenant,e);err!=nil{return nil,err}
 }`);
  });
}
