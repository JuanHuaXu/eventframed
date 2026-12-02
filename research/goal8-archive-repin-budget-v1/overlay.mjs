import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
function edit(file,changes){
 const path=dir+file+'_test.go';
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing budget anchor: '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit('handler',[
 ['  if os.Getenv("EF_ARCHIVE_RETRY")=="repin"{ctx=service.WithLabArchiveRepin(ctx)}\n  for range 3{',
  '  mode:=os.Getenv("EF_ARCHIVE_RETRY")\n  if mode!="nested"{ctx=service.WithLabArchiveRepin(ctx)}\n  for attempt:=range 4{\n   if attempt==3{\n    if mode!="budget"{break}\n    if !archiveMayExtend(ctx,time.Now()){scopedprobe.Count(ctx,"budgetDenied");break}\n    scopedprobe.Count(ctx,"extraPin")\n   }'],
]);
edit('handler_load',[
 ['Result string; HandlerUS int64;', 'Result string; HandlerUS,OfferUS int64;'],
 ['    traced,trace:=scopedprobe.Attach(ctx)','    traced,trace:=scopedprobe.Attach(context.WithValue(ctx,archiveOfferDeadlineKey{},x.due.Add(100*time.Millisecond)))'],
 ['archiveRepinSample{x.live,x.result,x.handlerUS,x.trace}','archiveRepinSample{x.live,x.result,x.handlerUS,x.us,x.trace}'],
 [' testArchiveRepin(t)',' testArchiveRepin(t)\n testArchiveRepinBudget(t)'],
 ['[]string{"nested","repin","repin","nested"}',
  '[]string{"fixed-25","budget-25","budget-25","fixed-25","fixed-50","budget-50","budget-50","fixed-50"}'],
 ['    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";retry=mode}',
  '    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";retry,mix,_=strings.Cut(mode,"-")}'],
]);
writeFileSync(dir+'repin_budget_test.go',`package libravdbstore
import (
 "context"
 "testing"
 "time"
)

type archiveOfferDeadlineKey struct{}

func archiveMayExtend(ctx context.Context, now time.Time) bool {
 if ctx.Err()!=nil{return false}
 due,ok:=ctx.Value(archiveOfferDeadlineKey{}).(time.Time)
 if !ok||due.IsZero(){return false}
 if deadline,ok:=ctx.Deadline();ok&&deadline.Before(due){due=deadline}
 return due.Sub(now)>=20*time.Millisecond
}

func testArchiveRepinBudget(t *testing.T){
 parent:=context.Background()
 now:=time.Now()
 eligible:=context.WithValue(parent,archiveOfferDeadlineKey{},now.Add(20*time.Millisecond))
 if !archiveMayExtend(eligible,now)||archiveMayExtend(eligible,now.Add(time.Nanosecond))||archiveMayExtend(parent,now){
  t.Fatal("offer deadline boundary broken")
 }
 call,cancel:=context.WithDeadline(eligible,now.Add(19*time.Millisecond))
 defer cancel()
 if archiveMayExtend(call,now){t.Fatal("earlier caller deadline ignored")}
 stopped,stop:=context.WithCancel(eligible)
 stop()
 if archiveMayExtend(stopped,now){t.Fatal("canceled call allowed another pin")}
}
`);
