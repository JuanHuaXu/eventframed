import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_';
function edit(file,changes,start='',end=''){
 const path=dir+file+'_test.go',src=readFileSync(path,'utf8');
 const lo=start?src.indexOf(start):0,hi=end?src.indexOf(end,lo+1):src.length;
 if(lo<0||hi<0)throw Error('Missing conflict section: '+file);
 let s=src.slice(lo,hi);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing conflict anchor: '+file+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,src.slice(0,lo)+s+src.slice(hi));
}
edit('repeated_archives',[
 [' rows []arcRow\n',' rows []arcRow\n publishedAt map[int]time.Time\n'],
],'type arcLab struct{','func(a *arcLab) path(');
edit('repeated_archives',[
 ['sealed map[int]int }','sealed map[int]int; pinnedAt time.Time }'],
 [' return v,nil',' v.pinnedAt=time.Now()\n return v,nil'],
]);
edit('repeated_archives',[
 [' f.rows++\n return rev,false,nil',
  ' if a.publishedAt==nil{a.publishedAt=make(map[int]time.Time)}\n a.publishedAt[rev]=time.Now()\n f.rows++\n return rev,false,nil'],
],'func(a *arcLab) handlerPut(','func(a *arcLab) withSpare(');
edit('archive_handler',[
 [' if err:=s.tenant(j.TenantID);err!=nil{return err}',' entered:=time.Now()\n if err:=s.tenant(j.TenantID);err!=nil{return err}'],
 [' wait:=scopedprobe.Start(ctx,"journalWait")',' lockStart:=time.Now()\n wait:=scopedprobe.Start(ctx,"journalWait")'],
 [' s.a.mu.Lock()\n wait()',' s.a.mu.Lock()\n locked:=time.Now()\n wait()'],
 [' if !compatible{scopedprobe.Count(ctx,"journalStale");return store.ErrStaleSnapshot}',
  ' if !compatible{\n  scopedprobe.Count(ctx,"journalStale")\n  s.traceArchiveWindow(ctx,j,entered,lockStart,locked)\n  return store.ErrStaleSnapshot\n }'],
],'func(s handlerArchiveStore) PutBayesianJournal(','func(s handlerArchiveStore) GetBayesianJournal(');
edit('archive_handler_load',[
 [' trace map[string]int64',' trace map[string]int64\n windows []archiveConflictWindow'],
 ['HandlerUS int64; Trace map[string]int64','HandlerUS,OfferUS int64; Trace map[string]int64; Windows []archiveConflictWindow'],
 ['    traced,trace:=scopedprobe.Attach(ctx)','    var windows []archiveConflictWindow\n    traced,trace:=scopedprobe.Attach(context.WithValue(ctx,archiveConflictKey{},&windows))'],
 ['trace:trace,','trace:trace,windows:windows,'],
 ['archiveRepinSample{x.live,x.result,x.handlerUS,x.trace}','archiveRepinSample{x.live,x.result,x.handlerUS,x.us,x.trace,x.windows}'],
 [' testArchivePendingAvailability(t)',' testArchivePendingAvailability(t)\n testArchiveWindowBands(t)'],
 ['[]string{"parse2","reuse2","reuse4","reuse4","reuse2","parse2"}','[]string{"mix25","mix50","mix50","mix25"}'],
 ['startupMode=mode}','startupMode="reuse4";mix=strings.TrimPrefix(mode,"mix")}'],
]);
writeFileSync(dir+'archive_window_probe_test.go',`package libravdbstore

import (
 "context"
 "testing"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
)

type archiveConflictKey struct{}
type archiveConflictWindow struct {
 Band string
 PinToWriteUS,PinToSubmitUS,LockWaitUS,WriteLeadToLockUS int64
}

func windowBand(write,submit,lockStart time.Time)string{
 switch{
 case write.Before(submit):return "before-submit"
 case write.Before(lockStart):return "before-lock-request"
 default:return "awaiting-lock"
 }
}

// The caller holds the same mutex that publishes archive receipt revisions.
func(s handlerArchiveStore) traceArchiveWindow(ctx context.Context,j model.BayesianJournalEntry,submit,lockStart,locked time.Time){
 out,_:=ctx.Value(archiveConflictKey{}).(*[]archiveConflictWindow)
 if out==nil{return}
 v,_:=ctx.Value(handlerArchiveViewKey{}).(*arcView)
 w:=archiveConflictWindow{Band:"unwitnessed"}
 defer func(){*out=append(*out,w)}()
 if v==nil||j.Snapshot!=s.snap(ctx,len(v.rows))||len(v.rows)>=len(s.a.rows){return}
 for _,r:=range s.a.rows[len(v.rows):]{
  if r.available.After(j.AsOf){continue}
  mark:=s.a.publishedAt[r.Revision]
  if mark.IsZero()||mark.Before(v.pinnedAt)||mark.After(locked){return}
  w=archiveConflictWindow{
   Band:windowBand(mark,submit,lockStart),
   PinToWriteUS:mark.Sub(v.pinnedAt).Microseconds(),
   PinToSubmitUS:submit.Sub(v.pinnedAt).Microseconds(),
   LockWaitUS:locked.Sub(lockStart).Microseconds(),
   WriteLeadToLockUS:locked.Sub(mark).Microseconds(),
  }
  return
 }
}

func testArchiveWindowBands(t *testing.T){
 submit:=time.Now()
 lock:=submit.Add(time.Millisecond)
 if windowBand(submit.Add(-time.Nanosecond),submit,lock)!="before-submit"||
  windowBand(submit,submit,lock)!="before-lock-request"||
  windowBand(lock,submit,lock)!="awaiting-lock"{t.Fatal("publication boundary misclassified")}
}
`);
