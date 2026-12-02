import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,changes,start='',end=''){
  const src=readFileSync(path,'utf8'), first=start?src.indexOf(start):0;
  const last=end?src.indexOf(end,first+1):src.length;
  if(first<0||last<0)throw Error('Missing profile section: '+path);
  let text=src.slice(first,last);
  for(const [a,b] of changes){
    if(text.split(a).length!==2)throw Error('Missing precise profile anchor: '+path+' '+a);
    text=text.replace(a,()=>b);
  }
  writeFileSync(path,src.slice(0,first)+text+src.slice(last));
}

const service='internal/service/';
writeFileSync(service+'research_archive_profile.go',`package service

import("context";"time")

type labArchiveProbeKey struct{}
type labArchiveNote func(string,time.Duration)
func WithLabArchiveProbe(ctx context.Context,fn func(string,time.Duration))context.Context{
 return context.WithValue(ctx,labArchiveProbeKey{},labArchiveNote(fn))
}
func LabArchiveSpan(ctx context.Context,label string)func(){
 fn,_:=ctx.Value(labArchiveProbeKey{}).(labArchiveNote)
 if fn==nil{return func(){}}
 start:=time.Now()
 return func(){fn(label,time.Since(start))}
}
func labArchivePartition(ctx context.Context,label string)(func(string),func()){
 fn,_:=ctx.Value(labArchiveProbeKey{}).(labArchiveNote)
 if fn==nil{return func(string){},func(){}}
 start:=time.Now()
 mark:=func(next string){
  end:=time.Now()
  fn(label,end.Sub(start))
  start,label=end,next
 }
 return mark,func(){mark("")}
}
type LabAuditTicks struct{
 Ticks,Pending,Blocked,Eligible,Started uint64
}
func(s *Service) LabArchiveAuditTicks()LabAuditTicks{
 q:=s.backgroundFuzz
 q.labArchiveTickMu.Lock()
 defer q.labArchiveTickMu.Unlock()
 return q.labArchiveTicks
}
`);
edit(service+'service.go',[
 ['(model.ContextPacket, error) {','(model.ContextPacket, error) {\n phase,finish:=labArchivePartition(ctx,"prepare")\n defer finish()'],
 ['\tresults, nominationContract, err :=',' phase("nomination")\n\tresults, nominationContract, err :='],
 ['\tcandidates := make([]model.Candidate,',' phase("rank")\n\tcandidates := make([]model.Candidate,'],
 ['\tjournal := model.BayesianJournalEntry{',' phase("journal")\n\tjournal := model.BayesianJournalEntry{'],
 ['\tshadow = journal.Report',' phase("packAudit")\n\tshadow = journal.Report'],
],'func (s *Service) recallOnce(','func markCorrelatedBayesianDecisions');

edit(service+'background_fuzz.go',[
 ['type backgroundFuzzQueue struct {\n','type backgroundFuzzQueue struct {\n labArchiveTickMu sync.Mutex\n labArchiveTicks LabAuditTicks\n'],
 ['\t\tcase <-ticker.C:\n\t\t\tif queue.service.activeRecalls.Load() != 0 {',`  case <-ticker.C:
   busy:=queue.service.activeRecalls.Load()!=0
   pending:=len(queue.jobs)>0
   queue.labArchiveTickMu.Lock()
   queue.labArchiveTicks.Ticks++
   if pending{
    queue.labArchiveTicks.Pending++
    if busy{queue.labArchiveTicks.Blocked++}else{queue.labArchiveTicks.Eligible++}
   }
   queue.labArchiveTickMu.Unlock()
   if busy {`],
 ['\t\t\tcase job := <-queue.jobs:\n\t\t\t\tqueue.execute(job)',`   case job:=<-queue.jobs:
    queue.labArchiveTickMu.Lock()
    queue.labArchiveTicks.Started++
    queue.labArchiveTickMu.Unlock()
    queue.execute(job)`],
]);
const store='internal/store/libravdbstore/';
const adapter=store+'research_archive_handler_test.go';
edit(adapter,[
 ['  hits,err:=v.files[id].Search(ctx,tenant,vec,cutoff,16)','  observe:=service.LabArchiveSpan(ctx,"nativeSearch")\n  hits,err:=v.files[id].Search(ctx,tenant,vec,cutoff,16)\n  observe()'],
 ['   v,err:=h.a.pin()','   observe:=service.LabArchiveSpan(ctx,"pin")\n   v,err:=h.a.pin()\n   observe()'],
]);
edit(adapter,[
 [' data,err:=json.Marshal(j)',' marshal:=service.LabArchiveSpan(ctx,"journalMarshal")\n data,err:=json.Marshal(j)\n marshal()'],
 [' s.a.mu.Lock();defer s.a.mu.Unlock()',' wait:=service.LabArchiveSpan(ctx,"journalOwnerWait")\n s.a.mu.Lock()\n wait()\n defer s.a.mu.Unlock()'],
 [' _,err=s.a.db.ExecContext(ctx,"INSERT INTO handler_journal VALUES(?,?)",j.ID,data)',' sqlWrite:=service.LabArchiveSpan(ctx,"journalInsert")\n _,err=s.a.db.ExecContext(ctx,"INSERT INTO handler_journal VALUES(?,?)",j.ID,data)\n sqlWrite()'],
],'func(s handlerArchiveStore) PutBayesianJournal(','func(s handlerArchiveStore) GetBayesianJournal(');

edit(store+'research_archive_handler_load_test.go',[
 [' "github.com/JuanHuaXu/eventframed/internal/model"',' "github.com/JuanHuaXu/eventframed/internal/model"\n "github.com/JuanHuaXu/eventframed/internal/service"'],
 [' err error\n}', ' err error\n timing *handlerLatency\n}'],
 ['type handlerLoadWave struct{','type handlerLatency struct{ Result string; Live bool; QueueUS,TotalUS int64; Parts map[string]int64 }\ntype handlerLoadWave struct{\n Profiles []handlerLatency\n OfferedAuditTicks,FinalAuditTicks service.LabAuditTicks'],
 [' go func(){\n  defer close(recallJobs)',' windowEnd:=make(chan service.LabAuditTicks,1)\n go func(){\n  defer close(recallJobs)'],
 [' var readers sync.WaitGroup',' go func(){time.Sleep(time.Until(start.Add(4*time.Second)));windowEnd<-h.runtime.LabArchiveAuditTicks()}()\n var readers sync.WaitGroup'],
 ['    code,fault,err:=handlerLoadCall(ctx,h,"/v1/context:recall",q,&out)',`    at:=time.Now()
    timing:=&handlerLatency{Live:live,QueueUS:at.Sub(x.due).Microseconds(),Parts:map[string]int64{}}
    traced:=service.WithLabArchiveProbe(ctx,func(label string,d time.Duration){timing.Parts[label]+=d.Microseconds()})
    code,fault,err:=handlerLoadCall(traced,h,"/v1/context:recall",q,&out)`],
 ['    recallDone<-reply','    timing.Result,timing.TotalUS=reply.result,done\n    reply.timing=timing\n    recallDone<-reply'],
 ['  x:=<-recallDone','  x:=<-recallDone\n  if x.timing!=nil{r.Profiles=append(r.Profiles,*x.timing)}'],
 [' readers.Wait()', ' readers.Wait()\n r.OfferedAuditTicks=<-windowEnd'],
 [' if r.Audit.EnqueuedTotal!=',' r.FinalAuditTicks=h.runtime.LabArchiveAuditTicks()\n if r.Audit.EnqueuedTotal!='],
 ['   scan:=bufio.NewScanner(pipe)','   scan:=bufio.NewScanner(pipe)\n   scan.Buffer(make([]byte,65536),4<<20)'],
]);
