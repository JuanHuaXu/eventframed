import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
function edit(path,changes,start='',end=''){
 const src=readFileSync(path,'utf8');
 const first=start?src.indexOf(start):0, last=end?src.indexOf(end,first+1):src.length;
 if(first<0||last<0)throw Error('Missing repin section: '+path);
 let s=src.slice(first,last);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing repin anchor: '+path+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,src.slice(0,first)+s+src.slice(last));
}
edit('internal/service/service.go',[
 ['const snapshotAttempts = 5','snapshotAttempts := 5\n if ctx.Value(labArchiveRepinKey{})==true {snapshotAttempts=1}'],
 ['packet, err := s.recallOnce(ctx, request)','attemptStart:=time.Now()\n  packet, err := s.recallOnce(ctx, request)\n  if errors.Is(err,store.ErrStaleSnapshot){\n   scopedprobe.Count(ctx,"staleAttempt")\n   scopedprobe.AddMicros(ctx,"staleWork",time.Since(attemptStart))\n  }'],
],'func (s *Service) Recall(','func (s *Service) recallOnce(');
writeFileSync('internal/service/research_archive_repin.go',`package service
import "context"
type labArchiveRepinKey struct{}
func WithLabArchiveRepin(ctx context.Context) context.Context {
 return context.WithValue(ctx,labArchiveRepinKey{},true)
}
`);
edit('internal/scopedprobe/probe.go',[
 ['func Count(ctx context.Context, name string) {',
  'func AddMicros(ctx context.Context,name string,d time.Duration){\n if p,_:=ctx.Value(key{}).(map[string]int64);p!=nil{p[name]+=d.Microseconds()}\n}\n\nfunc Count(ctx context.Context, name string) {'],
]);
edit(dir+'handler_test.go',[
 [' "github.com/JuanHuaXu/eventframed/internal/store"',' "github.com/JuanHuaXu/eventframed/internal/store"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"'],
 ['  for range 3{\n   v,err:=h.a.pin()','  if os.Getenv("EF_ARCHIVE_RETRY")=="repin"{ctx=service.WithLabArchiveRepin(ctx)}\n  for range 3{\n   scopedprobe.Count(ctx,"pins")\n   pin:=scopedprobe.Start(ctx,"pin")\n   v,err:=h.a.pin()\n   pin()'],
]);
edit(dir+'handler_test.go',[
 [' s.a.mu.Lock();defer s.a.mu.Unlock()',' wait:=scopedprobe.Start(ctx,"journalWait")\n s.a.mu.Lock()\n wait()\n defer s.a.mu.Unlock()'],
 [' base:=s.EventStore.Snapshot(ctx)',' motionTime:=scopedprobe.Start(ctx,"journalMotion")\n base:=s.EventStore.Snapshot(ctx)'],
 [' if !store.JournalSnapshotCompatible(j.Snapshot,s.snap(ctx,len(s.a.rows)),j.AsOf,motion){return store.ErrStaleSnapshot}',
  ' compatible:=store.JournalSnapshotCompatible(j.Snapshot,s.snap(ctx,len(s.a.rows)),j.AsOf,motion)\n motionTime()\n if !compatible{scopedprobe.Count(ctx,"journalStale");return store.ErrStaleSnapshot}'],
 [' _,err=s.a.db.ExecContext(ctx,"INSERT INTO handler_journal VALUES(?,?)",j.ID,data)',' insert:=scopedprobe.Start(ctx,"journalInsert")\n _,err=s.a.db.ExecContext(ctx,"INSERT INTO handler_journal VALUES(?,?)",j.ID,data)\n insert()'],
],'func(s handlerArchiveStore) PutBayesianJournal(','func(s handlerArchiveStore) GetBayesianJournal(');
edit(dir+'decode_test.go',[
 [' "github.com/JuanHuaXu/eventframed/internal/store"',' "github.com/JuanHuaXu/eventframed/internal/store"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"'],
 ['   hits,ok,err:=archiveRawInventory(ctx,f,tenant,vec,v.sealed[id],inv)','   native:=scopedprobe.Start(ctx,"nativeShard")\n   hits,ok,err:=archiveRawInventory(ctx,f,tenant,vec,v.sealed[id],inv)\n   native()'],
 ['  hits,err:=f.Search(ctx,tenant,vec,cutoff,16)','  mutable:=scopedprobe.Start(ctx,"mutableShard")\n  hits,err:=f.Search(ctx,tenant,vec,cutoff,16)\n  mutable()'],
]);
edit(dir+'handler_load_test.go',[
 [' "github.com/JuanHuaXu/eventframed/internal/model"',' "github.com/JuanHuaXu/eventframed/internal/model"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"'],
 [' borrowed bool',' borrowed bool\n trace map[string]int64'],
 [' HistoryBorrowed,LiveBorrowed int',' HistoryBorrowed,LiveBorrowed int\n Profiles []archiveRepinSample'],
 ['type handlerLoadRun struct{','type archiveRepinSample struct{Live bool; Result string; HandlerUS int64; Trace map[string]int64}\ntype handlerLoadRun struct{'],
 ['    code,fault,err:=handlerLoadCall(ctx,h,"/v1/context:recall",q,&out)','    traced,trace:=scopedprobe.Attach(ctx)\n    code,fault,err:=handlerLoadCall(traced,h,"/v1/context:recall",q,&out)'],
 ['handlerUS:ended.Sub(began).Microseconds(),','handlerUS:ended.Sub(began).Microseconds(),trace:trace,'],
 ['  if x.result=="queue_busy"{','  if x.trace!=nil{r.Profiles=append(r.Profiles,archiveRepinSample{x.live,x.result,x.handlerUS,x.trace})}\n  if x.result=="queue_busy"{'],
 [' testArchiveRecallBorrow(t)',' testArchiveRecallBorrow(t)\n testArchiveRepin(t)'],
 ['[]string{"shared-25","lanes-25","borrow-25","borrow-25","lanes-25","shared-25","borrow-50","lanes-50","shared-50"}','[]string{"nested","repin","repin","nested"}'],
 ['    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";queueMode,mix,_=strings.Cut(mode,"-")}','    retry:="nested"\n    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";retry=mode}'],
 ['"EF_ARCHIVE_RECALL_MIX="+mix,','"EF_ARCHIVE_RECALL_MIX="+mix,"EF_ARCHIVE_RETRY="+retry,'],
 ['   scan:=bufio.NewScanner(pipe)','   scan:=bufio.NewScanner(pipe)\n   scan.Buffer(make([]byte,65536),4<<20)'],
]);
writeFileSync(dir+'repin_test.go',`package libravdbstore
import (
 "context"
 "errors"
 "testing"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
 "github.com/JuanHuaXu/eventframed/internal/scopedprobe"
 "github.com/JuanHuaXu/eventframed/internal/service"
 "github.com/JuanHuaXu/eventframed/internal/store"
)
func testArchiveRepin(t *testing.T){
 ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
 defer cancel()
 h,err:=openArchiveHTTP(ctx,t.TempDir(),true)
 if err!=nil{t.Fatal(err)}
 defer h.close()
 for i:=1;i<=8;i++{arcHandlerCapture(t,ctx,h,i,false)}
 v,err:=h.a.pin()
 if err!=nil{t.Fatal(err)}
 defer v.release()
 arcHandlerCapture(t,ctx,h,9,false)
 q:=model.RecallRequest{ProtocolVersion:model.ProtocolVersion,TenantID:"a",SessionID:"forced-repin",Query:"who measured the gauge",AsOf:laneProbeCutoff,RecallK:8,PackK:8,TokenBudget:2000}
 for _,attempts:=range []int64{5,1}{
  pinCtx,tr:=scopedprobe.Attach(context.WithValue(ctx,handlerArchiveViewKey{},v))
  if attempts==1{pinCtx=service.WithLabArchiveRepin(pinCtx)}
  _,err=h.runtime.Recall(pinCtx,q)
  if !errors.Is(err,store.ErrStaleSnapshot)||tr["attempts"]!=attempts||tr["journalStale"]!=attempts{t.Fatalf("obsolete pin was not fenced: %v %v",err,tr)}
 }
 var packet model.ContextPacket
 arcHTTPCall(t,ctx,h,"POST","/v1/context:recall",q,&packet,200)
 j,err:=h.adapter.GetBayesianJournal(ctx,"a",packet.BayesianShadow.JournalID)
 if err!=nil||packet.Eligible!=9||!packet.BayesianShadow.JournalDurable||j.Snapshot!=packet.Snapshot{t.Fatalf("fresh pin not exact: %v",err)}
}
`);
