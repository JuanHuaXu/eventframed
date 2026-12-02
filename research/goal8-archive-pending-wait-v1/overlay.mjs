import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_';
function edit(file,changes){
 const path=dir+file+'_test.go';
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing pending wait anchor: '+file+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit('repeated_archives',[
 [' "sync"',' "sync"\n "sync/atomic"'],
 [' nativePending bool',' nativePending bool\n pendingNotice atomic.Pointer[archivePendingNotice]'],
 ['  a.nativePending=true','  a.nativePending=true\n  pending:=&archivePendingNotice{at:input.Event.AvailableAt,done:make(chan struct{})}\n  a.pendingNotice.Store(pending)\n  defer func(){a.pendingNotice.Store(nil);close(pending.done)}()'],
]);
edit('archive_handler',[
 ['  for range 3{\n   scopedprobe.Count(ctx,"pins")',`  canWait:=os.Getenv("EF_ARCHIVE_PENDING_POLICY")=="wait"
  for range 3{
   if canWait{
    pending:=h.a.pendingNotice.Load()
    wait:=archivePendingLimit(ctx,pending,q.AsOf,time.Now())
    if wait>0{
     canWait=false
     scopedprobe.Count(ctx,"pendingWait")
     done:=scopedprobe.Start(ctx,"pendingWaitUS")
     status:=archiveAwaitPending(ctx,pending.done,wait)
     done()
     scopedprobe.Count(ctx,status)
     if status=="pendingCanceled"{return model.ContextPacket{},ctx.Err()}
    }
   }
   scopedprobe.Count(ctx,"pins")`],
]);
edit('archive_handler_load',[
 ['    traced,trace:=scopedprobe.Attach(context.WithValue(ctx,archiveConflictKey{},&windows))',
  '    offerCtx:=context.WithValue(ctx,archivePendingDeadlineKey{},x.due.Add(100*time.Millisecond))\n    traced,trace:=scopedprobe.Attach(context.WithValue(offerCtx,archiveConflictKey{},&windows))'],
 [' testArchiveNativeCuts(t)',' testArchiveNativeCuts(t)\n testArchivePendingWait(t)'],
 ['[]string{"locked-25","detached-25","detached-25","locked-25","locked-50","detached-50","detached-50","locked-50"}',
  '[]string{"immediate-25","wait-25","wait-25","immediate-25","immediate-50","wait-50","wait-50","immediate-50"}'],
 ['    startupMode,nativeMode:="serial","locked"',
  '    startupMode,nativeMode,pendingPolicy:="serial","locked","immediate"'],
 ['startupMode="reuse4";nativeMode,mix,_=strings.Cut(mode,"-")}',
  'startupMode="reuse4";nativeMode="detached";pendingPolicy,mix,_=strings.Cut(mode,"-")}'],
 ['"EF_ARCHIVE_NATIVE_MODE="+nativeMode,','"EF_ARCHIVE_NATIVE_MODE="+nativeMode,"EF_ARCHIVE_PENDING_POLICY="+pendingPolicy,'],
]);
writeFileSync(dir+'archive_wait_pending_test.go',`package libravdbstore

import ("context";"testing";"time")

type archivePendingNotice struct{at time.Time;done chan struct{}}
type archivePendingDeadlineKey struct{}

func archivePendingLimit(ctx context.Context,p *archivePendingNotice,cutoff,now time.Time)time.Duration{
 if p==nil||p.at.After(cutoff)||ctx.Err()!=nil{return 0}
 due,ok:=ctx.Value(archivePendingDeadlineKey{}).(time.Time)
 if !ok||due.IsZero(){return 0}
 if until,ok:=ctx.Deadline();ok&&until.Before(due){due=until}
 return max(0,min(8*time.Millisecond,due.Sub(now)-20*time.Millisecond))
}

func archiveAwaitPending(ctx context.Context,done <-chan struct{},limit time.Duration)string{
 if ctx.Err()!=nil{return "pendingCanceled"}
 timer:=time.NewTimer(limit)
 defer timer.Stop()
 select{
 case <-ctx.Done():return "pendingCanceled"
 case <-done:return "pendingPublishedOrFailed"
 case <-timer.C:return "pendingExpired"
 }
}

func testArchivePendingWait(t *testing.T){
 ctx:=context.Background()
 at:=time.Now()
 p:=&archivePendingNotice{at:at,done:make(chan struct{})}
 offer:=context.WithValue(ctx,archivePendingDeadlineKey{},at.Add(100*time.Millisecond))
 if archivePendingLimit(offer,p,at,at)!=8*time.Millisecond||
  archivePendingLimit(offer,p,at.Add(-time.Nanosecond),at)!=0||
  archivePendingLimit(offer,p,at,at.Add(80*time.Millisecond))!=0||
  archivePendingLimit(ctx,p,at,at)!=0{t.Fatal("pending cutoff or offer budget broken")}
 short,cancel:=context.WithDeadline(offer,at.Add(23*time.Millisecond))
 defer cancel()
 if archivePendingLimit(short,p,at,at)!=3*time.Millisecond{t.Fatal("earlier deadline ignored")}
 if archiveAwaitPending(ctx,p.done,time.Microsecond)!="pendingExpired"{t.Fatal("wait did not expire")}
 close(p.done)
 if archiveAwaitPending(ctx,p.done,time.Second)!="pendingPublishedOrFailed"{t.Fatal("publication ignored")}
 stopped,stop:=context.WithCancel(offer)
 stop()
 if archivePendingLimit(stopped,p,at,at)!=0||archiveAwaitPending(stopped,p.done,time.Second)!="pendingCanceled"{t.Fatal("cancellation lost")}
}
`);
