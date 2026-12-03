import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

function edit(path,f) {
  let text=readFileSync(path,'utf8');
  f((old,next)=>{
    assert.equal(text.split(old).length,2,path+': '+old);
    text=text.replace(old,()=>next);
  });
  writeFileSync(path,text);
}

if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const count=String.raw`'"one(\'-eq 6\',\'-eq 6\')"'`;
    one(count,count.replace("-eq 6\\')","-eq 8\\')"));
    const a='node "$wakeStudy/overlay.mjs" apply';
    one(a,a+'\nnode "$offStudy/overlay.mjs" apply');
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if policy=="fast-wake8"{cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_WAKE=1")}',
      `if strings.Contains(policy,"wake"){
  cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_WAKE=1")
 }else{
  cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_OFF=1")
 }`);
    one('order:=[]string{"fast-depth128","fast-depth8","fast-wake8"}\n  if i==1{order[0],order[2]=order[2],order[0]}',
      'order:=[]string{"fast-off","fast-wake","fast-off-trace","fast-wake-trace"}\n  if i==1{order[0],order[3]=order[3],order[0];order[1],order[2]=order[2],order[1]}');
  });
  edit('internal/service/background_fuzz.go',one=>{
    const run='defer queue.wait.Done()';
    one(run,run+`
 if researchAuditWorkerOff{<-queue.ctx.Done();return}`);
    const add='func (queue *backgroundFuzzQueue) Enqueue(job backgroundFuzzJob) bool {';
    one(add,`var researchAuditWorkerOff=os.Getenv("EF_LAB_AUDIT_OFF")=="1"

`+add+`
 if researchAuditWorkerOff{
  queue.mu.Lock()
  queue.droppedTotal++
  queue.mu.Unlock()
  return false
 }`);
  });
  edit('internal/labrecall/probe.go',one=>one('Attempts int','Attempts int\n CandidateBuild,GraphRead,SnapshotRead,SupportRead,ResidualRead int64'));
  edit('internal/service/service.go',one=>{
    const graph='predictiveGraph, graphErr := s.store.GetPredictiveGraph(ctx, request.TenantID)';
    one(graph,`graphStart:=probe.Now()
 if probe!=nil{probe.CandidateBuild+=graphStart-modelStart}
 ${graph}
 if probe!=nil{probe.GraphRead+=probe.Now()-graphStart}`);
    const snap='snapshot := s.store.Snapshot(ctx)\n\tshadow := bayes.Evaluate';
    one(snap,`snapStart:=probe.Now()
 snapshot := s.store.Snapshot(ctx)
 if probe!=nil{probe.SnapshotRead+=probe.Now()-snapStart}
 shadow := bayes.Evaluate`);
    const cert='selectionCertificate, certificateErr := s.store.GetSelectionCertificate(ctx, request.TenantID)';
    one(cert,'certificateStart:=probe.Now()\n '+cert);
    const omitted='omittedCertificate, omittedErr := s.store.GetOmittedInfluenceCertificate(ctx, request.TenantID)';
    one(omitted,omitted+'\n if probe!=nil{probe.SupportRead+=probe.Now()-certificateStart}');
    const residual='cachedResiduals, err := s.loadResidualCandidates(ctx, request, queryDigest, candidates, shadow.Decisions, decisionIndexes)';
    one(residual,'residualStart:=probe.Now()\n '+residual+'\n if probe!=nil{probe.ResidualRead+=probe.Now()-residualStart}');
  });
}
