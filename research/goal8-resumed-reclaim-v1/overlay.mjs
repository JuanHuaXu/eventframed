import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function replace(source,...edits){
  for(const [a,b] of edits){
    if(source.split(a).length!==2)throw new Error('Nonunique anchor: '+a);
    source=source.replace(a,b);
  }
  return source;
}
function edit(file,...edits){
  const path=dir+file;
  writeFileSync(path,replace(readFileSync(path,'utf8'),...edits));
}
edit('research_full_backlog_restart_test.go',
  ['"EF_LAB_AUDIT_AGE=1")','"EF_LAB_AUDIT_AGE=1","EF_LAB_RESUMED_RECLAIM=1")'],
);
edit('research_segmented_daemon.go',
  [' stage="locate"\n mark:=', ` var reclaim [4]time.Duration
 var reclaimAttempts int
 var reclaimAt time.Time
 stage="locate"
 mark:=`],
  ['   if err:=r.sweep();err!=nil{return err}\n   err:=attempt()', `   sample:=labResumedReclaim&&stage=="reclaim"
   var started time.Time
   if sample{started=time.Now()}
   if err:=r.sweep();err!=nil{return err}
   if sample{reclaim[0]+=time.Since(started);started=time.Now()}
   err:=attempt()
   if sample{reclaimAttempts++;reclaim[1]+=time.Since(started);started=time.Now()}`],
  ['select{case <-ctx.Done():return ctx.Err();case <-time.After(2*time.Millisecond):}', `select{case <-ctx.Done():return ctx.Err();case <-time.After(2*time.Millisecond):}
   if sample{reclaim[2]+=time.Since(started)}`],
  ['  mark("reclaim")\n  if (len(batch)', `  mark("reclaim")
  if labResumedReclaim{reclaimAt=time.Now()}
  if (len(batch)`],
  ['  *rowsPlaced=len(batch)\n return false,rev,stage,nil', `  if !reclaimAt.IsZero(){
   reclaim[3]=time.Since(reclaimAt)
   fmt.Fprintf(os.Stderr,"LAB_RESUMED_RECLAIM %d %d %d %d %d %d %d %d\\n",
     reclaimAt.UnixNano(),rev,len(batch),reclaimAttempts,reclaim[0].Nanoseconds(),reclaim[1].Nanoseconds(),
     reclaim[2].Nanoseconds(),reclaim[3].Nanoseconds())
  }
  *rowsPlaced=len(batch)
 return false,rev,stage,nil`],
);
const reclaim=dir+'research_reclaim_pair.go';
let source=readFileSync(reclaim,'utf8');
const end=source.indexOf('// Only the private append store');
if(end<0)throw new Error('Pair function boundary missing');
const head=replace(source.slice(0,end),
  [' "errors"', ' "errors"\n "fmt"\n "os"'],
  ['rev int)error{', 'rev int)(endErr error){'],
  [' o.mu.Lock()\n defer o.mu.Unlock()', ` var spans [6]time.Duration
 var start, last time.Time
 var mode string
 stamp:=func(i int){
  if start.IsZero(){return}
  now:=time.Now()
  spans[i]+=now.Sub(last)
  last=now
 }
 if labResumedReclaim{
  start=time.Now();last=start
  mode="complete"
  defer func(){
   if errors.Is(endErr,errLabAppendPinned){mode="pinned"}else if endErr!=nil{mode="error"}
   fmt.Fprintf(os.Stderr,"LAB_RESUMED_PAIR %d %d %d %s %d %d %d %d %d %d %d\\n",
     start.UnixNano(),rev,len(ids),mode,spans[0].Nanoseconds(),spans[1].Nanoseconds(),
     spans[2].Nanoseconds(),spans[3].Nanoseconds(),spans[4].Nanoseconds(),spans[5].Nanoseconds(),
     time.Since(start).Nanoseconds())
  }()
 }
 o.mu.Lock()
 defer o.mu.Unlock()
 stamp(0)`],
  ['if o.pins[id]>0{return errLabAppendPinned}', 'if o.pins[id]>0{stamp(1);return errLabAppendPinned}'],
  [' image,err:=o.immutable(ctx,key)', ' stamp(1)\n image,err:=o.immutable(ctx,key)'],
  [' if present!=0&&present!=len(ids)', ' stamp(2)\n if present!=0&&present!=len(ids)'],
  ['  if err:=o.lane.labDeleteAppendPair(ctx,ids);err!=nil{return err}', `  deleteCtx:=ctx
  if labResumedReclaim{
   deleteCtx=libra.LabWithTxTiming(ctx,func(name string,d time.Duration){
    if name=="storage-commit"||name=="exact-storage-commit"{spans[4]+=d}
   })
  }
  if err:=o.lane.labDeleteAppendPair(deleteCtx,ids);err!=nil{return err}
  stamp(3)`],
  [' tx,err:=o.l.side.BeginTx(ctx,nil)', ' if !start.IsZero(){last=time.Now()}\n tx,err:=o.l.side.BeginTx(ctx,nil)'],
  [' if err:=tx.Commit();err!=nil{return err}', ' err=tx.Commit()\n stamp(5)\n if err!=nil{return err}'],
);
writeFileSync(reclaim,head+'var labResumedReclaim = os.Getenv("EF_LAB_RESUMED_RECLAIM") == "1"\n\n'+source.slice(end));
