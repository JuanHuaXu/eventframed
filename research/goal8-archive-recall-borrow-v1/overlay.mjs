import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
const path=dir+'handler_load_test.go';
let s=readFileSync(path,'utf8');
for(const [a,b] of [
 [' us,queueUS int64',' us,queueUS,handlerUS int64\n borrowed bool'],
 [' HistoryQueueUS,LiveQueueUS []int64',' HistoryQueueUS,LiveQueueUS,HistoryHandlerUS,LiveHandlerUS []int64\n HistoryBorrowed,LiveBorrowed int'],
 [' if n%4==0',' stride:=4\n if os.Getenv("EF_ARCHIVE_RECALL_MIX")=="50"{stride=2}\n if n%stride==0'],
 [' lanes:=newArchiveRecallLanes(os.Getenv("EF_ARCHIVE_RECALL_LANES")=="lanes")',
  ' mode:=os.Getenv("EF_ARCHIVE_RECALL_LANES")\n lanes:=newArchiveRecallLanes(mode=="lanes")\n var borrow *archiveRecallBorrow\n if mode=="borrow"{borrow=newArchiveRecallBorrow()}\n offer,closeQueue:=lanes.offer,lanes.close\n if borrow!=nil{offer,closeQueue=borrow.offer,borrow.close}'],
 ['  defer lanes.close()','  defer closeQueue()'],
 ['!lanes.offer(handlerLoadOffer{i,due},live)','!offer(handlerLoadOffer{i,due},live)'],
 [' for _,recallJobs:=range lanes.workers(){',' for worker,recallJobs:=range lanes.workers(){'],
 ['   for x:=range recallJobs{\n    queued:=time.Since(x.due).Microseconds()',
  '   for{\n    var x handlerLoadOffer\n    var ok,borrowed bool\n    if borrow!=nil{x,borrowed,ok=borrow.next(worker==2)}else{x,ok=<-recallJobs}\n    if !ok{return}\n    began:=time.Now()\n    queued:=began.Sub(x.due).Microseconds()'],
 ['    done:=time.Since(x.due).Microseconds()','    ended:=time.Now()\n    done:=ended.Sub(x.due).Microseconds()'],
 ['queueUS:queued,live:live,','queueUS:queued,handlerUS:ended.Sub(began).Microseconds(),borrowed:borrowed,live:live,'],
 ['  }else if x.live{r.LiveQueueUS=append(r.LiveQueueUS,x.queueUS)}else{r.HistoryQueueUS=append(r.HistoryQueueUS,x.queueUS)}',
  '  }else if x.live{\n   r.LiveQueueUS=append(r.LiveQueueUS,x.queueUS);r.LiveHandlerUS=append(r.LiveHandlerUS,x.handlerUS)\n   if x.borrowed{r.LiveBorrowed++}\n  }else{\n   r.HistoryQueueUS=append(r.HistoryQueueUS,x.queueUS);r.HistoryHandlerUS=append(r.HistoryHandlerUS,x.handlerUS)\n   if x.borrowed{r.HistoryBorrowed++}\n  }'],
 [' testArchiveRecallLanes(t)',' testArchiveRecallLanes(t)\n testArchiveRecallBorrow(t)'],
 ['[]string{"shared","lanes","lanes","shared"}',
  '[]string{"shared-25","lanes-25","borrow-25","borrow-25","lanes-25","shared-25","borrow-50","lanes-50","shared-50"}'],
 ['    queueMode:="shared"\n    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";queueMode=mode}',
  '    queueMode,mix:="shared","25"\n    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";queueMode,mix,_=strings.Cut(mode,"-")}'],
 ['"EF_ARCHIVE_RECALL_LANES="+queueMode,','"EF_ARCHIVE_RECALL_LANES="+queueMode,"EF_ARCHIVE_RECALL_MIX="+mix,'],
]){
 if(s.split(a).length!==2)throw Error('Missing Recall borrow anchor: '+a);
 s=s.replace(a,()=>b);
}
writeFileSync(path,s);
writeFileSync(dir+'borrow_test.go',`package libravdbstore

import (
 "sync"
 "testing"
)

type archiveRecallBorrow struct {
 ready *sync.Cond
 queue [2]chan handlerLoadOffer
 closed bool
}

func newArchiveRecallBorrow() *archiveRecallBorrow {
 return &archiveRecallBorrow{
  ready:sync.NewCond(&sync.Mutex{}),
  queue:[2]chan handlerLoadOffer{make(chan handlerLoadOffer,12),make(chan handlerLoadOffer,4)},
 }
}

func(q *archiveRecallBorrow) offer(x handlerLoadOffer, live bool)bool{
 q.ready.L.Lock()
 defer q.ready.L.Unlock()
 if q.closed{return false}
 i:=0
 if live{i=1}
 select{
 case q.queue[i]<-x:q.ready.Signal();return true
 default:return false
 }
}

func(q *archiveRecallBorrow) next(homeLive bool)(handlerLoadOffer,bool,bool){
 q.ready.L.Lock()
 defer q.ready.L.Unlock()
 i:=0
 if homeLive{i=1}
 for{
  select{case x:=<-q.queue[i]:return x,false,true;default:}
  select{case x:=<-q.queue[1-i]:return x,true,true;default:}
  if q.closed{return handlerLoadOffer{},false,false}
  q.ready.Wait()
 }
}

func(q *archiveRecallBorrow) close(){
 q.ready.L.Lock()
 defer q.ready.L.Unlock()
 q.closed=true
 q.ready.Broadcast()
}

func testArchiveRecallBorrow(t *testing.T){
 for _,homeLive:=range []bool{false,true}{
  q:=newArchiveRecallBorrow()
  room:=12
  if homeLive{room=4}
  for i:=range room{if !q.offer(handlerLoadOffer{n:i},homeLive){t.Fatal("home underfilled")}}
  if q.offer(handlerLoadOffer{},homeLive)||!q.offer(handlerLoadOffer{n:99},!homeLive){t.Fatal("reservation broke")}
  q.close()
  if q.offer(handlerLoadOffer{},homeLive){t.Fatal("accepted after close")}
  for i:=range room{
   x,borrowed,ok:=q.next(homeLive)
   if !ok||borrowed||x.n!=i{t.Fatal("home preference or FIFO broke")}
  }
  x,borrowed,ok:=q.next(homeLive)
  if !ok||!borrowed||x.n!=99{t.Fatal("idle worker did not borrow")}
  if _,_,ok=q.next(homeLive);ok{t.Fatal("close did not finish drain")}
 }
}
`);
