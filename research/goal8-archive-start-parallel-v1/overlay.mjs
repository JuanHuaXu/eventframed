import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_';
function edit(file,changes,start='',end=''){
 const path=dir+file+'_test.go',src=readFileSync(path,'utf8');
 const lo=start?src.indexOf(start):0,hi=end?src.indexOf(end,lo+1):src.length;
 if(lo<0||hi<0)throw Error('Missing startup section: '+file);
 let s=src.slice(lo,hi);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing startup anchor: '+file+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,src.slice(0,lo)+s+src.slice(hi));
}
edit('repeated_archives',[
 [' "github.com/JuanHuaXu/eventframed/internal/store"',' "github.com/JuanHuaXu/eventframed/internal/store"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"'],
]);
edit('repeated_archives',[
 [' fr,err:=a.db.QueryContext',' manifest:=scopedprobe.Start(ctx,"manifest")\n fr,err:=a.db.QueryContext'],
 [' var pending *arcRow',' manifest()\n verify:=scopedprobe.Start(ctx,"archivedVerify")\n err=a.startVerifyArchives(ctx,rows)\n verify()\n if err!=nil{return err}\n mutable:=scopedprobe.Start(ctx,"mutableVerify")\n var pending *arcRow'],
 [' for id,f:=range a.files{\n  own:=[]arcRow{}',' for id,f:=range a.files{\n  if f.status=="archived"{continue}\n  own:=[]arcRow{}'],
 [' for i:=range rows{\n  var x laneProbePayload',' mutable()\n index:=scopedprobe.Start(ctx,"availability")\n for i:=range rows{\n  var x laneProbePayload'],
 [' a.rows=rows\n retiring:=',' a.rows=rows\n index()\n recycle:=scopedprobe.Start(ctx,"startupRecycle")\n retiring:='],
 [' // The next archive name is never authoritative',' recycle()\n // The next archive name is never authoritative'],
],'func(a *arcLab) recover(','func(a *arcLab) capture');
edit('archive_handler',[
 [' lock,err:=os.OpenFile',' owner:=scopedprobe.Start(ctx,"owner")\n lock,err:=os.OpenFile'],
 [' h=&archiveHTTP{lock:',' owner()\n h=&archiveHTTP{lock:'],
 [' h.a,err=openArcLab(ctx,root,mode,fresh)',' archive:=scopedprobe.Start(ctx,"archive")\n h.a,err=openArcLab(ctx,root,mode,fresh)\n archive()'],
 [' meta,err:=Open(Config',' metaOpen:=scopedprobe.Start(ctx,"metaOpen")\n meta,err:=Open(Config'],
 [' h.adapter=handlerArchiveStore{',' metaOpen()\n init:=scopedprobe.Start(ctx,"serviceInit")\n h.adapter=handlerArchiveStore{'],
 [' return h,nil',' init()\n return h,nil'],
],'func openArchiveHTTP(','func(h *archiveHTTP) start');
edit('archive_handler_load',[
 [' Profiles []archiveRepinSample',' Profiles []archiveRepinSample\n Startup map[string]int64'],
 [' h,err:=openArchiveHTTP(ctx,root,seed)',' openCtx,startup:=scopedprobe.Attach(ctx)\n h,err:=openArchiveHTTP(openCtx,root,seed)'],
 [' r:=runHandlerLoad(t,ctx,h,from,count,phase,start)',' r:=runHandlerLoad(t,ctx,h,from,count,phase,start)\n r.Startup=startup'],
 [' testArchiveRepin(t)',' testArchiveRepin(t)\n testArchiveStartupVerification(t)'],
 ['[]string{"nested","repin","repin","nested"}','[]string{"serial","parallel","parallel","serial"}'],
 ['if p=="resumed"{auditMode="bounded-asof";decodeMode="late";retry=mode}','startupMode:="serial"\n    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";retry="repin";startupMode=mode}'],
 ['"EF_ARCHIVE_RETRY="+retry,','"EF_ARCHIVE_RETRY="+retry,"EF_ARCHIVE_STARTUP="+startupMode,'],
]);
writeFileSync(dir+'archive_start_test.go',`package libravdbstore
import ("context";"strings";"fmt";"os";"sort";"sync";"testing";"time")
type archiveStartupOverride struct{}
type sealedOpen struct { id int; rows []laneProbeRow; db *Store; err error }

func(a *arcLab) startVerifyArchives(ctx context.Context,rows []arcRow)error{
 var work []sealedOpen
 for id,f:=range a.files{if f.status=="archived"{work=append(work,sealedOpen{id:id})}}
 sort.Slice(work,func(i,j int)bool{return work[i].id<work[j].id})
 for i:=range work{
  for _,r:=range rows{if r.file==work[i].id{
   if !r.Ready{return fmt.Errorf("sealed inventory has unresolved receipt: file %d",work[i].id)}
   work[i].rows=append(work[i].rows,r.laneProbeRow)
  }}
  if len(work[i].rows)!=16{return fmt.Errorf("sealed inventory count: file %d",work[i].id)}
 }
 verify:=func(i int){
  w:=&work[i]
  if w.db,w.err=a.open(w.id,true);w.err!=nil{return}
  w.err=recycleCheck(ctx,w.db,w.rows)
 }
 parallel:=os.Getenv("EF_ARCHIVE_STARTUP")=="parallel"
 if p,ok:=ctx.Value(archiveStartupOverride{}).(bool);ok{parallel=p}
 if parallel&&len(work)>1{
  var wg sync.WaitGroup
  wg.Add(1)
  go func(){defer wg.Done();for i:=1;i<len(work);i+=2{verify(i)}}()
  for i:=0;i<len(work);i+=2{verify(i)}
  wg.Wait()
 }else{for i:=range work{verify(i)}}
 var first error
 for _,w:=range work{
  // The parent's rollback closes all handles, even when verification fails.
  a.files[w.id].db=w.db
  a.files[w.id].rows=len(w.rows)
  if first==nil&&w.err!=nil{first=fmt.Errorf("verify archive %d: %w",w.id,w.err)}
 }
 return first
}

func testArchiveStartupVerification(t *testing.T){
 ctx,cancel:=context.WithTimeout(context.Background(),8*time.Second)
 defer cancel()
 root:=t.TempDir()
 h,err:=openArchiveHTTP(ctx,root,true)
 if err!=nil{t.Fatal(err)}
 for i:=1;i<=34;i++{
  arcHandlerCapture(t,ctx,h,i,false)
  if i==17||i==33{if _,did,err:=h.a.maintain(ctx);err!=nil||!did{t.Fatalf("prepare two archives: %v",err)}}
 }
 if err=h.close();err!=nil{t.Fatal(err)}
 for _,parallel:=range []bool{false,true}{
  run:=context.WithValue(ctx,archiveStartupOverride{},parallel)
  h,err=openArchiveHTTP(run,root,false)
  if err!=nil||len(h.a.rows)!=34||h.a.nextArchive!=arcArchiveBase+2{t.Fatalf("intact restore failed: %v",err)}
  if parallel{if _,err=h.a.db.ExecContext(ctx,"UPDATE receipts SET digest='bad' WHERE revision=17");err!=nil{t.Fatal(err)}}
  if err=h.close();err!=nil{t.Fatal(err)}
 }
 for _,parallel:=range []bool{false,true}{
  run:=context.WithValue(ctx,archiveStartupOverride{},parallel)
  h,err=openArchiveHTTP(run,root,false)
  if err==nil{h.close();t.Fatal("bad sealed receipt reached ready")}
  if !strings.Contains(err.Error(),"verify archive"){t.Fatalf("wrong startup fence: %v",err)}
 }
}
`);
