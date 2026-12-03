import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const svc='internal/service/';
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
  edit(file,one=>one(
    'order:=[]string{"fast-wake-pair-flat-boot","fast-wake-pair-flat-asof-boot","fast-wake-pair-flat-large-boot","fast-wake-pair-flat-large-asof-boot"}',
    'order:=[]string{"fast-wake-pair-flat-asof-boot","fast-wake-pair-flat-asof-reserve-boot","fast-wake-pair-flat-large-asof-boot","fast-wake-pair-flat-large-asof-reserve-boot"}'));
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_AUDIT_RESERVE_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  for(const [source,target] of [['reserve.go.txt','research_audit_reserve.go'],['reserve_test.go.txt','research_audit_reserve_test.go']])
    copyFileSync(join(process.env.EF_AUDIT_RESERVE_STUDY,source),svc+target);
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>one('if reopen{cmd.Env=append',
    'if strings.Contains(policy,"reserve"){cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_RESERVE=1")}\n if reopen{cmd.Env=append'));
  const wake=process.env.wakeStudy;
  assert.match(wake,/\/ef-daemon-worker-off\.[^/]+\/research\/goal6-daemon-audit-wake-v1$/);
  edit(join(wake,'wake.go.txt'),one=>{
    one(`select{
 case job:=<-queue.jobs:
  *credit=false
  return job,true
 default:
  return backgroundFuzzJob{},false
 }`,`job,ok:=queue.researchAuditPick()
 if ok{*credit=false}
 return job,ok`);
  });
  edit(join(wake,'wake_test.go.txt'),one=>one('old:=researchAuditWake',
    't.Run("reserved_lane",testResearchAuditReserve)\n old:=researchAuditWake'));
  edit(svc+'background_fuzz.go',one=>{
    one('labFromWake bool','labFromWake bool\n labLane int');
    one('labIdle chan struct{}',`labIdle chan struct{}
 labReserved chan backgroundFuzzJob
 labMaxCut time.Time
 labOrdinarySince int
 labCohorts [2]researchAuditCohort`);
    one('queue.wait.Add(1)',`if researchAuditReserve&&policy.QueueCapacity==8{
  queue.jobs=make(chan backgroundFuzzJob,7)
  queue.labReserved=make(chan backgroundFuzzJob,1)
 }
 queue.wait.Add(1)`);
    const dedup='if _, exists := queue.dedup[job.dedupKey]; exists {';
    one(dedup,`job.labLane=queue.researchAuditLane(job)
 queue.labCohorts[job.labLane].Nominated++
 `+dedup+'\n queue.labCohorts[job.labLane].Dedup++');
    one('select {\n\tcase queue.jobs <- job:',`destination:=queue.jobs
 if queue.labReserved!=nil&&job.labLane==1{destination=queue.labReserved}
 select {
 case destination <- job:`);
    one('queue.enqueuedTotal++','queue.enqueuedTotal++\n queue.labCohorts[job.labLane].Accepted++');
    one('delete(queue.dedup, job.dedupKey)\n\t\tqueue.droppedTotal++',
      'delete(queue.dedup, job.dedupKey)\n queue.labCohorts[job.labLane].Dropped++\n queue.droppedTotal++');
    one('queue.lastResult = &result','queue.lastResult = &result\n age:=time.Since(job.labEnqueued)\n queue.researchAuditResult(job,result.Status,age)');
    one('queue.labCompleteAgeNS=append(queue.labCompleteAgeNS,time.Since(job.labEnqueued).Nanoseconds())',
      'queue.labCompleteAgeNS=append(queue.labCompleteAgeNS,age.Nanoseconds())');
    one('Capacity: cap(queue.jobs), QueueDepth: len(queue.jobs),',
      'Capacity: cap(queue.jobs)+cap(queue.labReserved), QueueDepth: len(queue.jobs)+len(queue.labReserved),');
    one('LabTicks:queue.labTicks,','LabAuditCohorts:[2]model.LabAuditCohort{model.LabAuditCohort(queue.labCohorts[0]),model.LabAuditCohort(queue.labCohorts[1])},\n LabTicks:queue.labTicks,');
  });
  edit('internal/model/background_fuzz.go',one=>one('type BackgroundFuzzQueueStatus struct {',`type LabAuditCohort struct {
 Nominated,Accepted,Completed,Timely,Stale,Failed,Dropped,Dedup uint64
}
type BackgroundFuzzQueueStatus struct {
 LabAuditCohorts [2]LabAuditCohort`));
}
