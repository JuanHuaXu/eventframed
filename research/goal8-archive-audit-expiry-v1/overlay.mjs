import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing audit expiry anchor: '+path+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit('internal/model/background_fuzz.go',[
 ['\tStaleTotal        uint64','\tExpiredTotal uint64 `json:"expired_total"`\n\tStaleTotal        uint64'],
]);
edit('internal/service/background_fuzz.go',[
 ['type backgroundFuzzJob struct {','type backgroundFuzzJob struct {\n labQueuedClock time.Time'],
 ['\tstaleTotal        uint64','\texpiredTotal uint64\n\tstaleTotal        uint64'],
 ['job.labEnqueued=now','job.labEnqueued=now\n job.labQueuedClock=time.Now()'],
 ['var lastStart time.Time\n ticker :=','var lastStart time.Time\n expire:=auditOS.Getenv("EF_ARCHIVE_AUDIT_EXPIRY")=="1"\n ticker :='],
 ['\t\t\tselect {\n\t\t\tcase job := <-queue.jobs:\n\t\t\t\tlastStart = time.Now()\n queue.execute(job)\n\t\t\tdefault:\n\t\t\t}',`  if expire{
    if job,ok:=queue.labNextUnexpired();ok{lastStart=time.Now();queue.execute(job)}
   }else{
    select{case job:=<-queue.jobs:lastStart=time.Now();queue.execute(job);default:}
   }`],
 ['StaleTotal: queue.staleTotal,','StaleTotal: queue.staleTotal, ExpiredTotal: queue.expiredTotal,'],
]);
writeFileSync('internal/service/research_archive_audit_expiry.go',`package service

import (
 "fmt"
 "os"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
)

func LabArchiveAuditExpired(now,queued time.Time)bool {
 return !queued.IsZero()&&now.Sub(queued)>=25*time.Millisecond
}

func(q *backgroundFuzzQueue)labNextUnexpired()(backgroundFuzzJob,bool){
 for range cap(q.jobs){
  select{
  case job:=<-q.jobs:
   now:=time.Now()
   if !LabArchiveAuditExpired(now,job.labQueuedClock){return job,true}
   r:=model.BackgroundFuzzResultSummary{
    JobID:job.id,Status:"expired",CompletedAt:now.UTC(),TriggerReason:job.triggerReason,
    AnswerCertainty:job.answerCertainty,EventCount:len(job.eventIDs),PerturbationCount:len(job.perturbations),
   }
   if !job.labAuditQueuedAt.IsZero(){
    age:=now.Sub(job.labAuditQueuedAt).Microseconds()
    fmt.Fprintf(os.Stderr,"LAB_AUDIT_AGE expired %d 0 %d\\n",age,age)
   }
   if q.policy.LabAdmission!=nil{q.policy.LabAdmission.release()}
   if len(job.detached)>0&&q.policy.LabExecution!=nil{q.policy.LabExecution.Detached.Add(-int64(len(job.detached)))}
   q.mu.Lock()
   delete(q.dedup,job.dedupKey)
   q.expiredTotal++
   q.lastResult=&r
   if q.policy.LabTerminal!=nil{q.policy.LabTerminal(now.Sub(job.labQueuedClock),r.Status)}
   q.mu.Unlock()
  default:return backgroundFuzzJob{},false
  }
 }
 return backgroundFuzzJob{},false
}
`);
const dir='internal/store/libravdbstore/research_archive_';
edit(dir+'handler_load_test.go',[
 [' "github.com/JuanHuaXu/eventframed/internal/scopedprobe"',' "github.com/JuanHuaXu/eventframed/internal/scopedprobe"\n "github.com/JuanHuaXu/eventframed/internal/service"\n "strconv"'],
 [' if n%stride==0',' seed:=archiveScheduleSeed()\n if (n+int(archiveScheduleHash(seed,n/stride)%uint64(stride)))%stride==0'],
 ['start.Add(time.Duration(i)*25*time.Millisecond)','start.Add(time.Duration(i)*25*time.Millisecond+archiveScheduleJitter(i,6))'],
 ['start.Add(time.Duration(i)*10*time.Millisecond)','start.Add(time.Duration(i)*10*time.Millisecond+archiveScheduleJitter(i,4))'],
 ['r.Audit.CompletedTotal+r.Audit.StaleTotal+r.Audit.FailedTotal','r.Audit.CompletedTotal+r.Audit.StaleTotal+r.Audit.FailedTotal+r.Audit.ExpiredTotal'],
 [' testArchiveActiveReceiptParity(t)',' testArchiveActiveReceiptParity(t)\n testArchiveAuditExpiry(t)'],
 ['[]string{"native-25","receipt-25","receipt-25","native-25","native-50","receipt-50","receipt-50","native-50"}',
  '[]string{"fifo-25","expiry-25","expiry-25","fifo-25","fifo-50","expiry-50","expiry-50","fifo-50"}'],
 ['    startupMode,nativeMode,pendingPolicy,readMode:="serial","locked","immediate","native"',
  '    startupMode,nativeMode,pendingPolicy,readMode:="serial","locked","immediate","native"\n    expiry,schedule:="0","0"'],
 ['readMode,mix,_=strings.Cut(mode,"-")}','readMode="receipt";schedule=[]string{"17","31","53","79"}[i/2];policy,m,_:=strings.Cut(mode,"-");mix=m;if policy=="expiry"{expiry="1"}}'],
 ['"EF_ARCHIVE_ACTIVE_READ="+readMode,','"EF_ARCHIVE_ACTIVE_READ="+readMode,"EF_ARCHIVE_AUDIT_EXPIRY="+expiry,"EF_ARCHIVE_OFFER_SCHEDULE="+schedule,'],
]);
const loadPath=dir+'handler_load_test.go';
const load=readFileSync(loadPath,'utf8');
writeFileSync(loadPath,load+`
func archiveScheduleSeed()uint64{
 seed,_:=strconv.ParseUint(os.Getenv("EF_ARCHIVE_OFFER_SCHEDULE"),10,64)
 return seed
}
func archiveScheduleHash(seed uint64,i int)uint64{
 if seed==0{return 0}
 x:=seed+uint64(i)*0x9e3779b97f4a7c15
 x=(x^(x>>30))*0xbf58476d1ce4e5b9
 x=(x^(x>>27))*0x94d049bb133111eb
 return x^(x>>31)
}
func archiveScheduleJitter(i,span int)time.Duration{
 seed:=archiveScheduleSeed()
 if seed==0||i==0{return 0}
 return time.Duration(int(archiveScheduleHash(seed+uint64(span),i)%uint64(2*span+1))-span)*time.Millisecond
}
func testArchiveAuditExpiry(t *testing.T){
 at:=time.Now()
 if service.LabArchiveAuditExpired(at,time.Time{})||
  service.LabArchiveAuditExpired(at.Add(25*time.Millisecond-time.Nanosecond),at)||
  !service.LabArchiveAuditExpired(at.Add(25*time.Millisecond),at){t.Fatal("incorrect audit expiry boundary")}
}
`);
writeFileSync(dir+'audit_expiry_test.go','package libravdbstore\n');
