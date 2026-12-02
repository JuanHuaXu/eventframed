import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_';
function edit(file,changes,start='',end=''){
 const path=dir+file+'_test.go',src=readFileSync(path,'utf8');
 const lo=start?src.indexOf(start):0,hi=end?src.indexOf(end,lo+1):src.length;
 if(lo<0||hi<0)throw Error('Missing availability section: '+file);
 let s=src.slice(lo,hi);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing availability anchor: '+file+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,src.slice(0,lo)+s+src.slice(hi));
}
edit('repeated_archives',[
 [' mutable:=scopedprobe.Start(ctx,"mutableVerify")',' reuse:=archiveReuseAvailability(ctx)\n mutable:=scopedprobe.Start(ctx,"mutableVerify")'],
 ['   _,err=recycleExact(ctx,f.db,r.laneProbeRow,laneProbeCutoff)','   verified,checkErr:=recycleExact(ctx,f.db,r.laneProbeRow,laneProbeCutoff)\n   err=checkErr'],
 ['   if err!=nil{return err}\n   n++','   if err!=nil{return err}\n   if reuse{rows[r.Revision-1].available=verified.AvailableAt}\n   n++'],
 [' for i:=range rows{\n  var x laneProbePayload',' for i:=range rows{\n  if reuse{if rows[i].available.IsZero(){return errors.New("verified availability missing")};continue}\n  var x laneProbePayload'],
],'func(a *arcLab) recover(','func(a *arcLab) capture');
edit('archive_start',[
 [' rows []laneProbeRow;', ' rows []laneProbeRow; times []time.Time;'],
 ['  w.err=recycleCheck(ctx,w.db,w.rows)',`  w.err=recycleCount(ctx,w.db,len(w.rows))
  if w.err!=nil{return}
  reuse:=archiveReuseAvailability(ctx)
  if reuse{w.times=make([]time.Time,len(w.rows))}
  for j,r:=range w.rows{
   event,err:=recycleExact(ctx,w.db,r,laneProbeCutoff)
   if err!=nil{w.err=err;return}
   if reuse{w.times[j]=event.AvailableAt}
  }`],
 [' parallel:=os.Getenv("EF_ARCHIVE_STARTUP")=="parallel"\n if p,ok:=ctx.Value(archiveStartupOverride{}).(bool);ok{parallel=p}\n if parallel&&len(work)>1{\n  var wg sync.WaitGroup\n  wg.Add(1)\n  go func(){defer wg.Done();for i:=1;i<len(work);i+=2{verify(i)}}()\n  for i:=0;i<len(work);i+=2{verify(i)}\n  wg.Wait()\n }else{for i:=range work{verify(i)}}',` workers:=1
 switch os.Getenv("EF_ARCHIVE_STARTUP"){
 case "parallel","parse2","reuse2":workers=2
 case "reuse4":workers=4
 }
 if p,ok:=ctx.Value(archiveStartupOverride{}).(bool);ok{workers=1;if p{workers=2}}
 var wg sync.WaitGroup
 for w:=1;w<min(workers,len(work));w++{
  wg.Add(1)
  go func(){defer wg.Done();for i:=w;i<len(work);i+=workers{verify(i)}}()
 }
 for i:=0;i<len(work);i+=workers{verify(i)}
 wg.Wait()`],
 ['  if first==nil&&w.err!=nil{first=fmt.Errorf("verify archive %d: %w",w.id,w.err)}',
  '  if first==nil&&w.err!=nil{first=fmt.Errorf("verify archive %d: %w",w.id,w.err)}\n  if w.err==nil{for j,at:=range w.times{rows[w.rows[j].Revision-1].available=at}}'],
 [' defer cancel()\n root:=t.TempDir()',' defer cancel()\n ctx=context.WithValue(ctx,archiveReuseKey{},true)\n root:=t.TempDir()'],
]);
edit('archive_handler_load',[
 [' testArchiveStartupVerification(t)',' testArchiveStartupVerification(t)\n testArchivePendingAvailability(t)'],
 ['[]string{"serial","parallel","parallel","serial"}','[]string{"parse2","reuse2","reuse4","reuse4","reuse2","parse2"}'],
]);
writeFileSync(dir+'archive_start_reuse_test.go',`package libravdbstore
import (
 "context"
 "encoding/json"
 "os"
 "testing"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
)
type archiveReuseKey struct{}

func archiveReuseAvailability(ctx context.Context)bool{
 if value,ok:=ctx.Value(archiveReuseKey{}).(bool);ok{return value}
 mode:=os.Getenv("EF_ARCHIVE_STARTUP")
 return mode=="reuse2"||mode=="reuse4"
}

func testArchivePendingAvailability(t *testing.T){
 for _,present:=range []bool{false,true}{
  root:=t.TempDir()
  ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
  h,err:=openArchiveHTTP(ctx,root,true)
  if err!=nil{cancel();t.Fatal(err)}
  arcHandlerCapture(t,ctx,h,1,false)
  if present{
   arcHandlerCapture(t,ctx,h,2,false)
   err=mustAffect(h.a.db.ExecContext(ctx,"UPDATE receipts SET ready=0 WHERE revision=2"))
  }else{
   payload:=laneProbeInput(2)
   payload.Event.EmbeddingModel=archiveHandlerModel()
   raw,e:=json.Marshal(payload)
   if e!=nil{t.Fatal(e)}
   _,err=h.a.db.ExecContext(ctx,"INSERT INTO receipts VALUES(?,?,?,?,?,0)",payload.Event.ID,2,h.a.active,raw,laneProbeDigest(raw))
  }
  if err!=nil{t.Fatal(err)}
  if err=h.close();err!=nil{t.Fatal(err)}
  h,err=openArchiveHTTP(context.WithValue(ctx,archiveReuseKey{},true),root,false)
  if err!=nil{t.Fatal(err)}
  want:=1
  if present{want=2}
  if len(h.a.rows)!=want{t.Fatal("pending receipt decision changed")}
  for i,row:=range h.a.rows{
   if !row.Ready||!row.available.Equal(arcHandlerTurn(i+1).Turn.AvailableAt){t.Fatal("witness mismatch after pending recovery")}
  }
  cutoff:=arcHandlerTurn(1).Turn.AvailableAt
  q:=model.RecallRequest{ProtocolVersion:model.ProtocolVersion,TenantID:"a",SessionID:"witness-cutoff",Query:"who measured the gauge",AsOf:cutoff,RecallK:8,PackK:8,TokenBudget:2000}
  var result model.ContextPacket
  arcHTTPCall(t,ctx,h,"POST","/v1/context:recall",q,&result,200)
  if result.Eligible!=1||!result.BayesianShadow.JournalDurable{t.Fatal("cutoff equality or journal diverged")}
  if err=h.close();err!=nil{t.Fatal(err)}
  cancel()
 }
}
`);
