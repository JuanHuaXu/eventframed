import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const st='internal/store/libravdbstore/';
function edit(file,apply){
  let source=readFileSync(file,'utf8');
  apply((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_CAPTURE_SELECTIVE_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  for(const [src,dst] of [['selective.go.txt','research_capture_selective.go'],['selective_test.go.txt','research_capture_selective_test.go']])
    copyFileSync(join(process.env.EF_CAPTURE_SELECTIVE_STUDY,src),st+dst);
  edit(join(process.env.checkpointStudy,'checkpoint_test.go.txt'),one=>{
    const a='t.Run("dwell_contract",testResearchCaptureDwell)';
    one(a,a+'\n t.Run("selective_arrivals",testResearchCaptureSelective)');
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{672804213,91815542}','[]int{110638907,37169114}');
    one('phase00-dwell-boot','phase00-selective-dwell-boot');
    one('phase11-dwell-boot','phase11-selective-dwell-boot');
  });
  edit(st+'research_capture_group.go',one=>{
    one('var commitFailure error','var commitFailure error\n var priorArrival captureArrival');
    one('if commitFailure==nil&&captureDwellEnabled&&n<q.limit{',
      'if commitFailure==nil&&captureDwellEnabled&&n<q.limit&&useSelectiveCaptureWindow(priorArrival,batch[:n]){');
    one('if commitFailure != nil {',
      'if captureDwellEnabled{priorArrival=latestCaptureArrival(priorArrival,batch[:n])}\n if commitFailure != nil {');
  });
}
