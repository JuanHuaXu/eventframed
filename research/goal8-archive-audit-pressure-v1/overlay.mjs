import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
const dir='internal/store/libravdbstore/research_archive_';
edit('internal/service/background_fuzz.go',[
 ['pace:=20*time.Millisecond','pressure:=auditOS.Getenv("EF_ARCHIVE_AUDIT_PACE")=="pressure"\n pace:=20*time.Millisecond'],
 ['if queue.service.activeRecalls.Load() != 0 && (!labBoundedAudit() || !LabArchiveAuditPaceReady(time.Since(lastStart),pace)) {',`active:=queue.service.activeRecalls.Load()
   interval:=pace
   var elapsed time.Duration
   accelerated:=false
   if active!=0{
    elapsed=time.Since(lastStart)
    if pressure&&labBoundedAudit()&&elapsed>=12*time.Millisecond&&elapsed<20*time.Millisecond{
     if labArchiveAuditPressure(active,len(queue.jobs)){interval=12*time.Millisecond;accelerated=true
     }else if len(queue.jobs)>0{labAuditPressureDefers.Add(1)}
    }
   }
   if active!=0 && (!labBoundedAudit() || !LabArchiveAuditPaceReady(elapsed,interval)) {`],
 ['select{case job:=<-queue.jobs:lastStart=time.Now();queue.execute(job);default:}',
  'select{case job:=<-queue.jobs:if accelerated{labAuditPressureStarts.Add(1)};lastStart=time.Now();queue.execute(job);default:}'],
]);
const helper='internal/service/research_archive_audit_expiry.go';
edit(helper,[[' "fmt"',' "fmt"\n "sync/atomic"']]);
writeFileSync(helper,readFileSync(helper,'utf8')+`
var labAuditPressureStarts,labAuditPressureDefers atomic.Uint64

func labArchiveAuditPressure(active int64, backlog int)bool {
 return active==1&&backlog>=2
}

func LabArchiveAuditPressureCounts()(uint64,uint64){
 return labAuditPressureStarts.Load(),labAuditPressureDefers.Load()
}

func LabArchiveAuditPressureRule(active int64,backlog int)bool{
 return labArchiveAuditPressure(active,backlog)
}
`);

edit(dir+'handler_load_test.go',[
 ['[]string{"native20-25","receipt20-25","receipt12-25","native12-25","receipt20-25","native12-25","native20-25","receipt12-25","native12-50","receipt12-50","receipt20-50","native20-50","receipt12-50","native20-50","native12-50","receipt20-50"}',
  '[]string{"native20-50","receipt20-50","pressure-50","receipt12-50","receipt20-50","receipt12-50","native20-50","pressure-50","receipt12-50","pressure-50","receipt20-50","native20-50","pressure-50","native20-50","receipt12-50","receipt20-50"}'],
 ['"367","401","443","479"','"503","541","577","613"'],
 ['auditHydrate:="native"','auditHydrate:="native"\n    recallRate:="100"'],
 ['if strings.HasSuffix(policy,"12"){pace="12"}',
  'if strings.HasSuffix(policy,"12"){pace="12"};if policy=="pressure"{pace="pressure";auditHydrate="receipt"};if i>=8{recallRate="200"}'],
 ['"EF_ARCHIVE_AUDIT_HYDRATE="+auditHydrate,','"EF_ARCHIVE_AUDIT_HYDRATE="+auditHydrate,"EF_ARCHIVE_RECALL_RATE="+recallRate,'],
 ['AuditHydrate,AuditPace,AuditSchedule string','AuditHydrate,AuditPace,AuditSchedule string\n AuditEarlyStarts,AuditEarlyDefers uint64\n RecallOffers int'],
 ['captureDone,recallDone:=make(chan handlerLoadReply,offers),make(chan handlerLoadReply,400)',
  `recallOffers,recallSpacing,recallJitter:=400,10*time.Millisecond,4
 if os.Getenv("EF_ARCHIVE_RECALL_RATE")=="200"{recallOffers,recallSpacing,recallJitter=800,5*time.Millisecond,2}
 captureDone,recallDone:=make(chan handlerLoadReply,offers),make(chan handlerLoadReply,recallOffers)`],
 ['for i:=0;i<400;i++{','for i:=0;i<recallOffers;i++{'],
 ['start.Add(time.Duration(i)*10*time.Millisecond+archiveScheduleJitter(i,4))',
  'start.Add(time.Duration(i)*recallSpacing+archiveScheduleJitter(i,recallJitter))'],
 ['proofs:=make([]handlerLoadReply,0,400)','proofs:=make([]handlerLoadReply,0,recallOffers)'],
 ['for range 400{','for range recallOffers{'],
 ['r.PeakPaths=h.a.peakPaths',
  'r.PeakPaths=h.a.peakPaths\n r.RecallOffers=400\n if os.Getenv("EF_ARCHIVE_RECALL_RATE")=="200"{r.RecallOffers=800}\n r.AuditEarlyStarts,r.AuditEarlyDefers=service.LabArchiveAuditPressureCounts()'],
 ['testArchiveAuditHydration(t)',`testArchiveAuditHydration(t)
 for _,active:=range []int64{0,1,2,4}{
  for _,depth:=range []int{0,1,2,4}{
   if service.LabArchiveAuditPressureRule(active,depth)!=(active==1&&depth>=2){t.Fatal("wrong pressure boundary")}
  }
 }`],
]);
