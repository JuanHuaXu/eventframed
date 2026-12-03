import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,fn){
  let s=readFileSync(file,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(file,s);
}
const [mode,driver,measure]=process.argv.slice(2);
const imp='"github.com/JuanHuaXu/eventframed/internal/labrecall"';
if(mode==='prepare'){
  edit(driver,one=>one('-eq 6','-eq 8'));
  edit(measure,one=>{
    const a='node "$daemonstudy/overlay.mjs" apply "$st/store.go" cmd/eventframed/main.go';
    one(a,`${a}
mkdir -p internal/labrecall
cp "$recallstudy/probe.go.txt" internal/labrecall/probe.go
cp "$recallstudy/client.go.txt" cmd/eventframed/research_recall_probe_test.go
node "$recallstudy/overlay.mjs" apply`);
  });
}else{
  assert.equal(mode,'apply');
  edit('internal/api/server.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"',`${imp}
 "github.com/JuanHuaXu/eventframed/internal/store/libravdbstore"
 "github.com/JuanHuaXu/eventframed/internal/model"`);
    const begin='func (s *Server) recall(writer http.ResponseWriter, request *http.Request) {';
    one(begin,`${begin}
 ctx:=request.Context()
 var probe *labrecall.Probe
 if request.Header.Get("X-EF-Lab-Trace")=="1"{
  ctx,probe=labrecall.Start(ctx)
  trace:=&libravdbstore.ResearchFGTrace{Now:probe.Now}
  ctx=libravdbstore.WithResearchFGTrace(ctx,trace)
  writer.Header().Add("Trailer","EF-Lab-Probe")
  defer func(){
   probe.HTTP=probe.Now()
   b,e:=json.Marshal(struct{Server *labrecall.Probe;Journals []*libravdbstore.ResearchFGSpan}{probe,trace.Journals})
   if e==nil{writer.Header().Set("EF-Lab-Probe",string(b))}
  }()
 }
 decodeStart:=probe.Now()`);
    const a='\tresponse, err := s.service.Recall(request.Context(), input)';
    const boundary='\n}\n\nfunc (s *Server) recallOpenClaw';
    one(a+'\n\tif err != nil {\n\t\tif errors.Is(err, store.ErrStaleSnapshot) {\n\t\t\twriteError(writer, http.StatusConflict, "snapshot_changed", err)\n\t\t\treturn\n\t\t}\n\t\tif writeDependencyUnavailable(writer, err) {\n\t\t\treturn\n\t\t}\n\t\twriteError(writer, http.StatusBadRequest, "recall_rejected", err)\n\t\treturn\n\t}\n\twriteJSON(writer, http.StatusOK, response)'+boundary,
      ` serveStart:=probe.Now()
 if probe!=nil{probe.Decode=serveStart-decodeStart}
 response,err:=s.service.Recall(ctx,input)
 writeStart:=probe.Now()
 if probe!=nil{probe.Service=writeStart-serveStart}
 if err!=nil{
  if errors.Is(err,store.ErrStaleSnapshot){writeError(writer,http.StatusConflict,"snapshot_changed",err);return}
  if writeDependencyUnavailable(writer,err){return}
  writeError(writer,http.StatusBadRequest,"recall_rejected",err)
  return
 }
 writeJSON(writer,http.StatusOK,response)
 if probe!=nil{probe.Encode=probe.Now()-writeStart}`+boundary);
  });
  edit('internal/service/service.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"',imp+'\n "github.com/JuanHuaXu/eventframed/internal/model"');
    const begin='func (s *Service) recallOnce(ctx context.Context, request model.RecallRequest) (model.ContextPacket, error) {';
    one(begin,begin+'\n probe:=labrecall.Get(ctx)\n if probe!=nil{probe.Attempts++}');
    const search='results, nominationContract, err := s.nominateCandidates(ctx, request, queryText, vector, searchLimit)';
    one(search,`searchStart:=probe.Now()
 ${search}
 modelStart:=probe.Now()
 if probe!=nil{probe.Search+=modelStart-searchStart}`);
    const rank='deltas, deltaErr := s.materializeRankDeltas(ctx, request, queryDigest, snapshot, candidates)';
    one(rank,`rankStart:=probe.Now()
 if probe!=nil{probe.Model+=rankStart-modelStart}
 ${rank}`);
    one('journal := model.BayesianJournalEntry{',`if probe!=nil{probe.Rank+=probe.Now()-rankStart}
 journal := model.BayesianJournalEntry{`);
    one('if err := s.store.PutBayesianJournal(ctx, journal); err != nil {',`receiptStart:=probe.Now()
 receiptErr:=s.store.PutBayesianJournal(ctx,journal)
 packStart:=probe.Now()
 if probe!=nil{probe.Receipt+=packStart-receiptStart}
 if err:=receiptErr;err!=nil{`);
    const done='s.nominateBackgroundFuzz(request, queryDigest, vector, candidates, packet)';
    one(done,`${done}
 if probe!=nil{probe.Pack+=probe.Now()-packStart}`);
  });
  edit('internal/model/background_fuzz.go',one=>one('type BackgroundFuzzQueueStatus struct {',`type BackgroundFuzzQueueStatus struct {
 LabTicks uint64
 LabBusyTicks uint64
 LabDispatchAgeNS []int64
 LabCompleteAgeNS []int64`));
  edit('internal/service/background_fuzz.go',one=>{
    one('type backgroundFuzzJob struct {','type backgroundFuzzJob struct {\n labEnqueued time.Time');
    one('type backgroundFuzzQueue struct {',`type backgroundFuzzQueue struct {
 labTicks,labBusyTicks uint64
 labDispatchAgeNS,labCompleteAgeNS []int64`);
    one('queue.dedup[job.dedupKey] = time.Time{}','job.labEnqueued=now\n queue.dedup[job.dedupKey] = time.Time{}');
    one('if queue.service.activeRecalls.Load() != 0 {',`busy:=queue.service.activeRecalls.Load()!=0
   queue.mu.Lock()
   queue.labTicks++
   if busy{queue.labBusyTicks++}
   queue.mu.Unlock()
   if busy{`);
    one('queue.running = 1','queue.running = 1\n if len(queue.labDispatchAgeNS)<1024{queue.labDispatchAgeNS=append(queue.labDispatchAgeNS,time.Since(job.labEnqueued).Nanoseconds())}');
    one('queue.completedTotal++','queue.completedTotal++\n  if len(queue.labCompleteAgeNS)<1024{queue.labCompleteAgeNS=append(queue.labCompleteAgeNS,time.Since(job.labEnqueued).Nanoseconds())}');
    one('status := model.BackgroundFuzzQueueStatus{',`status := model.BackgroundFuzzQueueStatus{
  LabTicks:queue.labTicks, LabBusyTicks:queue.labBusyTicks,
  LabDispatchAgeNS:append([]int64(nil),queue.labDispatchAgeNS...),
  LabCompleteAgeNS:append([]int64(nil),queue.labCompleteAgeNS...),`);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('type daemonOffer struct{', 'type daemonOffer struct{\n Probe *recallProbe\n ClientNS,FirstByteNS int64');
    one('type daemonWave struct{','type daemonWave struct{\n CadenceMS int\n Profile bool\n AfterIdle model.BackgroundFuzzQueueStatus');
    one('cmd.Env=[]string{"HOME="+root,"GOMAXPROCS=4","EF_DAEMON_FIXTURE_ROOT="+root,"EF_DAEMON_FIXTURE_POLICY="+policy}',
      `if strings.Contains(policy,"fast"){cmd.Args=append(cmd.Args,"--background-fuzz-interval-ms","50")}
 cmd.Env=[]string{"HOME="+root,"GOMAXPROCS=4","EF_DAEMON_FIXTURE_ROOT="+root,"EF_DAEMON_FIXTURE_POLICY=off"}`);
    one('func serviceOffer(p *daemonProcess,root string,o *daemonOffer){','func serviceOffer(p *daemonProcess,root string,o *daemonOffer,profile bool){');
    one('o.Code,e=wire(p.client,"/v1/context:recall",recallPayload(o.ID),&r)','o.Code,e=wireRecall(p.client,recallPayload(o.ID),&r,profile,o)');
    one('z:=daemonWave{Seed:seed,Policy:policy,Offers:makeOffers(seed,policy)}',
      `z:=daemonWave{Seed:seed,Policy:policy,Offers:makeOffers(seed,"off"),CadenceMS:30000,Profile:strings.Contains(policy,"trace")}
 if strings.Contains(policy,"fast"){z.CadenceMS=50}`);
    one(`if policy!="off"{
  var a,b daemonOffer
  a.Op,a.ID,b.Op,b.ID="backup","backup-950","backup","backup-951"
  var w sync.WaitGroup
  w.Go(func(){serviceOffer(p,root,&a)})
  w.Go(func(){serviceOffer(p,root,&b)})
  w.Wait()
  if a.Error!=""||b.Error!=""||!(a.Code==200&&b.Code==400||a.Code==400&&b.Code==200){
   t.Fatalf("backup slot control: %+v %+v",a,b)
  }
  z.Refusals=1
 }`,'');
    one('serviceOffer(p,root,o)','serviceOffer(p,root,o,z.Profile)');
    one('captureOK(t,p,turn("after-backups"',`if z.CadenceMS==50{
  time.Sleep(7*time.Second)
  confirmLate(t,p,"stable-idle-audit-example")
  time.Sleep(500*time.Millisecond)
  if c,e:=wire(p.client,"/v1/invariants:fuzz-queue",nil,&z.AfterIdle);e!=nil||c!=200{t.Fatal("missing idle audit status")}
 }
 captureOK(t,p,turn("after-backups"`);
    one('order:=[]string{"off","interleave","serial"}\n  if i==1{order[0],order[2]=order[2],order[0]}',
      'order:=[]string{"off","trace","fast","fast-trace"}\n  if i==1{order[0],order[3]=order[3],order[0];order[1],order[2]=order[2],order[1]}');
  });
}
