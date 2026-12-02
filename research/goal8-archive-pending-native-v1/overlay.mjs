import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_';
function edit(file,changes,start='',end=''){
 const path=dir+file+'_test.go',src=readFileSync(path,'utf8');
 const lo=start?src.indexOf(start):0,hi=end?src.indexOf(end,lo+1):src.length;
 if(lo<0||hi<0)throw Error('Missing pending native section: '+file);
 let s=src.slice(lo,hi);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing pending native anchor: '+file+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,src.slice(0,lo)+s+src.slice(hi));
}
edit('repeated_archives',[
 [' publishedAt map[int]time.Time',' publishedAt map[int]time.Time\n nativePending bool\n nativeHook func(string)'],
]);
edit('repeated_archives',[
 [' if a.failed{return 0,false,laneProbeUnavailable}',
  ' if a.failed{return 0,false,laneProbeUnavailable}\n if a.nativePending{return 0,false,laneProbeFull}'],
 [' if put,err:=f.db.Put(ctx,input.Event,input.Vector,digest);err!=nil||put.Duplicate{return 0,false,fmt.Errorf("unproved capture: %v",err)}',` write:=func()error{
  put,err:=f.db.Put(ctx,input.Event,input.Vector,digest)
  if err!=nil||put.Duplicate{return fmt.Errorf("unproved capture: %v",err)}
  return nil
 }
 if archiveDetachedNative(ctx){
  reserved:=a.active
  hook:=a.nativeHook
  a.nativePending=true
  err=func()error{
   a.mu.Unlock()
   defer a.mu.Lock()
   if hook!=nil{hook("before-native")}
   if e:=write();e!=nil{return e}
   if hook!=nil{hook("after-native")}
   return nil
  }()
  a.nativePending=false
  if err!=nil{return 0,false,err}
  if a.failed||a.active!=reserved||a.files[reserved]!=f||f.status!="active"||len(a.rows)+1!=rev{
   return 0,false,laneProbeUnavailable
  }
 }else if err=write();err!=nil{return 0,false,err}`],
],'func(a *arcLab) handlerPut(','func(a *arcLab) withSpare(');
edit('archive_handler_load',[
 [' if root:=os.Getenv("EF_HANDLER_LOAD_ROOT");root!=""{',
  ' if root:=os.Getenv("EF_ARCHIVE_NATIVE_CUT_ROOT");root!=""{archiveNativeKillChild(t,root);return}\n if root:=os.Getenv("EF_HANDLER_LOAD_ROOT");root!=""{'],
 [' testArchiveWindowBands(t)',' testArchiveWindowBands(t)\n testArchiveNativeDetached(t)\n testArchiveNativeCuts(t)'],
 ['[]string{"mix25","mix50","mix50","mix25"}','[]string{"locked-25","detached-25","detached-25","locked-25","locked-50","detached-50","detached-50","locked-50"}'],
 ['startupMode="reuse4";mix=strings.TrimPrefix(mode,"mix")}',
  'startupMode="reuse4";nativeMode,mix,_=strings.Cut(mode,"-")}'],
 ['    startupMode:="serial"','    startupMode,nativeMode:="serial","locked"'],
 ['"EF_ARCHIVE_STARTUP="+startupMode,','"EF_ARCHIVE_STARTUP="+startupMode,"EF_ARCHIVE_NATIVE_MODE="+nativeMode,'],
]);
writeFileSync(dir+'archive_pending_native_test.go',`package libravdbstore
import (
 "context"
 "errors"
 "fmt"
 "os"
 "os/exec"
 "strings"
 "syscall"
 "testing"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
 "github.com/JuanHuaXu/eventframed/internal/store"
)

type archiveDetachedKey struct{}
func archiveDetachedNative(ctx context.Context)bool{
 detached,_:=ctx.Value(archiveDetachedKey{}).(bool)
 return detached||os.Getenv("EF_ARCHIVE_NATIVE_MODE")=="detached"
}

func testArchiveNativeDetached(t *testing.T){
 ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
 defer cancel()
 h,err:=openArchiveHTTP(ctx,t.TempDir(),true)
 if err!=nil{t.Fatal(err)}
 defer h.close()
 for i:=1;i<=2;i++{arcHandlerCapture(t,ctx,h,i,false)}
 ready,release:=make(chan struct{}),make(chan struct{})
 result:=make(chan error,1)
 h.a.nativeHook=func(stage string){
  if stage=="after-native"{close(ready);select{case <-release:case <-ctx.Done():}}
 }
 capture:=arcHandlerTurn(3)
 go func(){
  code,_,e:=handlerLoadCall(context.WithValue(ctx,archiveDetachedKey{},true),h,"/v1/turns:capture",capture,&model.ObserveResponse{})
  if e==nil&&code!=200{e=fmt.Errorf("publication returned %d",code)}
  result<-e
 }()
 released:=false
 defer func(){
  if !released{close(release);<-result}
 }()
 select{case <-ready:case <-ctx.Done():t.Fatal("native writer did not park")}
 arcHTTPCall(t,ctx,h,"POST","/v1/turns:capture",arcHandlerTurn(4),nil,503)
 q:=model.RecallRequest{ProtocolVersion:model.ProtocolVersion,TenantID:"a",SessionID:"parked-native",Query:"who measured the gauge",AsOf:laneProbeCutoff,RecallK:8,PackK:8,TokenBudget:2000}
 var packet model.ContextPacket
 arcHTTPCall(t,ctx,h,"POST","/v1/context:recall",q,&packet,200)
 if !packet.BayesianShadow.JournalDurable||packet.Eligible!=2{t.Fatal("pending native bytes changed visibility or blocked journal")}
 j,err:=h.adapter.GetBayesianJournal(ctx,"a",packet.BayesianShadow.JournalID)
 if err!=nil||j.Snapshot!=packet.Snapshot{t.Fatal("old-view journal missing")}
 close(release)
 released=true
 if err=<-result;err!=nil{t.Fatal(err)}
 j.ID="old-after-publish"
 if err=h.adapter.PutBayesianJournal(ctx,j);!errors.Is(err,store.ErrStaleSnapshot){t.Fatalf("published relevant row did not reject old journal: %v",err)}
 q.SessionID="after-native-publish"
 arcHTTPCall(t,ctx,h,"POST","/v1/context:recall",q,&packet,200)
 if packet.Eligible!=3{t.Fatal("ready receipt not visible")}
}

func archiveNativeKillChild(t *testing.T,root string){
 ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
 defer cancel()
 h,err:=openArchiveHTTP(ctx,root,true)
 if err!=nil{t.Fatal(err)}
 arcHandlerCapture(t,ctx,h,1,false)
 cut:=os.Getenv("EF_ARCHIVE_NATIVE_CUT")
 h.a.nativeHook=func(stage string){
  if stage!=cut{return}
  fmt.Println("ARCHIVE_NATIVE_CUT",stage)
  if err:=syscall.Kill(os.Getpid(),syscall.SIGKILL);err!=nil{panic(err)}
  select{}
 }
 arcHandlerCapture(t,context.WithValue(ctx,archiveDetachedKey{},true),h,2,false)
 t.Fatal("missing native crash cut")
}

func testArchiveNativeCuts(t *testing.T){
 ctx,cancel:=context.WithTimeout(context.Background(),10*time.Second)
 defer cancel()
 exe,err:=os.Executable()
 if err!=nil{t.Fatal(err)}
 for _,cut:=range []string{"before-native","after-native"}{
  root:=t.TempDir()
  cmd:=exec.CommandContext(ctx,exe,"-test.run=^TestResearchArchiveHandlerLoad$")
  cmd.Env=append(os.Environ(),"EF_ARCHIVE_NATIVE_CUT_ROOT="+root,"EF_ARCHIVE_NATIVE_CUT="+cut)
  out,err:=cmd.CombinedOutput()
  var death *exec.ExitError
  if !errors.As(err,&death)||death.Sys().(syscall.WaitStatus).Signal()!=syscall.SIGKILL||!strings.Contains(string(out),"ARCHIVE_NATIVE_CUT "+cut){t.Fatalf("missing %s: %v %s",cut,err,out)}
  h,err:=openArchiveHTTP(context.WithValue(ctx,archiveReuseKey{},true),root,false)
  want:=1
  if cut=="after-native"{want=2}
  if err!=nil||len(h.a.rows)!=want{t.Fatalf("pending reopen %s failed: %v",cut,err)}
  arcHandlerCapture(t,ctx,h,1,true)
  arcHandlerCapture(t,ctx,h,2,want==2)
  arcHandlerCapture(t,ctx,h,3,false)
  if err=h.close();err!=nil{t.Fatal(err)}
 }
}
`);
