import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
const path=dir+'handler_load_test.go';
let s=readFileSync(path,'utf8');
for(const [a,b] of [
 [' us int64\n result string',' us,queueUS int64\n result string'],
 [' RawRanked,RawHydrated,RawFallback uint64',' RawRanked,RawHydrated,RawFallback uint64\n HistoryBusy,LiveBusy int\n HistoryQueueUS,LiveQueueUS []int64'],
 [' captureJobs,recallJobs:=make(chan handlerLoadOffer,16),make(chan handlerLoadOffer,16)',
  ' captureJobs:=make(chan handlerLoadOffer,16)\n lanes:=newArchiveRecallLanes(os.Getenv("EF_ARCHIVE_RECALL_LANES")=="lanes")'],
 ['  defer close(recallJobs)','  defer lanes.close()'],
 ['   select{case recallJobs<-handlerLoadOffer{i,due}:default:\n    _,live:=handlerLoadCutoff(i)\n    recallDone<-handlerLoadReply{result:"queue_busy",live:live}}',
  '   _,live:=handlerLoadCutoff(i)\n   if !lanes.offer(handlerLoadOffer{i,due},live){recallDone<-handlerLoadReply{result:"queue_busy",live:live}}'],
 [' for range 3{',' for _,recallJobs:=range lanes.workers(){'],
 ['   for x:=range recallJobs{\n    cutoff,live:=','   for x:=range recallJobs{\n    queued:=time.Since(x.due).Microseconds()\n    cutoff,live:='],
 ['reply:=handlerLoadReply{us:done,live:live,','reply:=handlerLoadReply{us:done,queueUS:queued,live:live,'],
 ['  switch x.result{\n  case "packet":',
  '  if x.result=="queue_busy"{\n   if x.live{r.LiveBusy++}else{r.HistoryBusy++}\n  }else if x.live{r.LiveQueueUS=append(r.LiveQueueUS,x.queueUS)}else{r.HistoryQueueUS=append(r.HistoryQueueUS,x.queueUS)}\n  switch x.result{\n  case "packet":'],
 [' testArchiveDecodeParity(t)',' testArchiveDecodeParity(t)\n testArchiveRecallLanes(t)'],
 ['[]string{"eager","late","late","eager"}','[]string{"shared","lanes","lanes","shared"}'],
 ['if p=="resumed"{auditMode="bounded-asof";decodeMode=mode}',
  'queueMode:="shared"\n    if p=="resumed"{auditMode="bounded-asof";decodeMode="late";queueMode=mode}'],
 ['"EF_ARCHIVE_LATE_DECODE="+decodeMode,','"EF_ARCHIVE_LATE_DECODE="+decodeMode,"EF_ARCHIVE_RECALL_LANES="+queueMode,'],
]){
 if(s.split(a).length!==2)throw Error('Missing Recall lanes anchor: '+a);
 s=s.replace(a,()=>b);
}
writeFileSync(path,s);
writeFileSync(dir+'lanes_test.go',`package libravdbstore

import "testing"

type archiveRecallLanes struct {
 history,live chan handlerLoadOffer
}

func newArchiveRecallLanes(split bool) archiveRecallLanes {
 if !split {
  shared := make(chan handlerLoadOffer,16)
  return archiveRecallLanes{history:shared,live:shared}
 }
 return archiveRecallLanes{history:make(chan handlerLoadOffer,12),live:make(chan handlerLoadOffer,4)}
}

func(l archiveRecallLanes) workers() [3]<-chan handlerLoadOffer {
 return [3]<-chan handlerLoadOffer{l.history,l.history,l.live}
}

func(l archiveRecallLanes) offer(x handlerLoadOffer, live bool) bool {
 queue:=l.history
 if live{queue=l.live}
 select {
 case queue<-x:return true
 default:return false
 }
}

func(l archiveRecallLanes) close() {
 close(l.history)
 if l.history!=l.live{close(l.live)}
}

func testArchiveRecallLanes(t *testing.T) {
 for _,liveFirst:=range []bool{false,true}{
  split:=newArchiveRecallLanes(true)
  a,b:=12,4
  if liveFirst {a,b=b,a}
  for i:=range a {if !split.offer(handlerLoadOffer{n:i},liveFirst){t.Fatal("first lane underfilled")}}
  if split.offer(handlerLoadOffer{},liveFirst){t.Fatal("first lane consumed sibling capacity")}
  for i:=range b {if !split.offer(handlerLoadOffer{n:i},!liveFirst){t.Fatal("second lane starved")}}
  if split.offer(handlerLoadOffer{},!liveFirst){t.Fatal("total capacity exceeded")}
  split.close()
  for _,c:=range []chan handlerLoadOffer{split.history,split.live}{
   i:=0
   for x:=range c {if x.n!=i{t.Fatal("lane reordered offers")};i++}
   if i!=cap(c){t.Fatal("drain lost accepted offers")}
  }
 }
 shared:=newArchiveRecallLanes(false)
 for i:=range 16{if !shared.offer(handlerLoadOffer{n:i},i%4==0){t.Fatal("shared underfilled")}}
 if shared.offer(handlerLoadOffer{},true)||shared.offer(handlerLoadOffer{},false){t.Fatal("shared exceeded capacity")}
 shared.close()
 i:=0
 for x:=range shared.history{if x.n!=i{t.Fatal("shared FIFO reordered offers")};i++}
 if i!=16{t.Fatal("shared drain lost accepted offers")}
}
`);
