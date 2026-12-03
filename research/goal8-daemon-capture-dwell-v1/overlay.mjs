import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const store='internal/store/libravdbstore/';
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
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_CAPTURE_DWELL_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  for(const [src,dst] of [['dwell.go.txt','research_capture_dwell.go'],['dwell_test.go.txt','research_capture_dwell_test.go']])
    copyFileSync(join(process.env.EF_CAPTURE_DWELL_STUDY,src),store+dst);
  const setup=process.env.checkpointStudy;
  assert.match(setup,/\/ef-daemon-first-group\.[^/]+\/research\/goal8-daemon-native-checkpoint-v1$/);
  edit(join(setup,'checkpoint_test.go.txt'),one=>{
    const anchor='func TestResearchNativeCheckpoint(t *testing.T){';
    one(anchor,anchor+`
 if os.Getenv("EF_CHECKPOINT_TEST_CHILD")==""{
  t.Run("dwell_contract",testResearchCaptureDwell)
  t.Run("capture_process_cut",TestResearchCaptureGroupProcessCuts)
 }`);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('phase00-trace-boot','phase00-dwell-boot');
    one('phase11-trace-boot','phase11-dwell-boot');
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"dwell"){cmd.Env=append(cmd.Env,"EF_LAB_CAPTURE_DWELL=1")}\n if reopen{cmd.Env=append');
  });
  edit(store+'store.go',one=>one('type Store struct {','type Store struct {\n labCaptureDwell captureDwellStats'));
  edit(store+'research_capture_group.go',one=>{
    one('type captureGroupJob struct {','type captureGroupJob struct {\n queued time.Time');
    one('labboot.Mark("capture_queued")','job.queued=time.Now()\n labboot.Mark("capture_queued")');
    const next='if commitFailure != nil {';
    one(next,`if commitFailure==nil&&captureDwellEnabled&&n<q.limit{
  startDwell:=time.Now()
  n=q.fillCaptureWindow(&batch,n,captureDwell)
  if strings.HasPrefix(first.id,"capture-"){
   s.labCaptureDwell.Windows.Add(1)
   s.labCaptureDwell.WindowNS.Add(uint64(time.Since(startDwell).Nanoseconds()))
  }
 }
 `+next);
    one('"context"','"context"\n "strings"');
    one('if groupErr == nil {\n\t\t\tversion := s.snapshot.RuntimeVersion',
      'if groupErr == nil {\n s.noteCaptureWindow(batch,newRows[:newCount])\n version := s.snapshot.RuntimeVersion');
  });
  edit(store+'research_daemon_delta_oracle.go',one=>{
    one('CapturePhases labownership.CapturePhaseReport','CapturePhases labownership.CapturePhaseReport\n Dwell captureDwellReport');
    one('proof.CapturePhases=labownership.PhaseSnapshot()','proof.CapturePhases=labownership.PhaseSnapshot()\n proof.Dwell=s.labCaptureDwell.snapshot()');
  });
}
