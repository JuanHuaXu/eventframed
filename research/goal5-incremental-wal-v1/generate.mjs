import assert from 'node:assert/strict';
import {heapModes} from '../goal5-incremental-heap-v1/generate.mjs';

function edit(s,pairs){
 for(const [a,b] of pairs){
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
 }
 return s;
}
export function commitHook(s){
 return edit(s,[
  ['type foldedQueue struct {','type foldedQueue struct {\n beforeCommit func(documentBatch)error'],
  ['for _, m := range b.ops {\n\t\tif m.remove {',`
  if q.beforeCommit!=nil{if e:=q.beforeCommit(b);e!=nil{return e}}
  for _,m:=range b.ops{
   if m.remove{`],
 ]);
}
export function modes(base){
 return edit(heapModes(base),[
  ['"os"','"os"\n "path/filepath"\n "reflect"'],
  ['Recorder string','Recorder,Source string\n AcceptTotalUS,AcceptMaxUS int64\n Replayed int'],
  ['rate int, hybrid, retain bool','rate int, hybrid, retain,durable bool'],
  ['queue:=newFoldedQueue(seed,seed[0].AvailableAt)',`
   var queue *foldedQueue
   var wal *sourceWAL
   var path string
   if durable{
    path=filepath.Join(t.TempDir(),"source.log")
    var e error
    wal,e=openSource(path,seed,seed[0].AvailableAt,true)
    if e!=nil{t.Fatal(e)}
    defer func(){if wal.file!=nil{_ = wal.file.Close()}}()
    queue=wal.q
   }else{queue=newFoldedQueue(seed,seed[0].AvailableAt)}`],
  ['if retain{row.Recorder="raw"}','if retain{row.Recorder="raw"}\n row.Source="memory"\n if durable{row.Source="wal"}'],
  ['if applyErr=queue.apply(batches[i-1],at);applyErr!=nil{break}',`
   began:=time.Now()
   if wal!=nil{_,_,applyErr=wal.accept(batches[i-1],at)}else{applyErr=queue.apply(batches[i-1],at)}
   elapsed:=time.Since(began).Microseconds()
   row.AcceptTotalUS+=elapsed
   row.AcceptMaxUS=max(row.AcceptMaxUS,elapsed)
   if applyErr!=nil{break}`],
  ['// The index oracle is built only after the timed window.',`
  if wal!=nil{
   if e:=wal.file.Close();e!=nil{t.Fatal(e)}
   wal.file=nil
   replay,e:=openSource(path,seed,seed[0].AvailableAt,false)
   if e!=nil{t.Fatal(e)}
   defer replay.file.Close()
   if !reflect.DeepEqual(queue.docs,replay.q.docs)||replay.q.current!=revisions||len(replay.seen)!=revisions{
    t.Fatal("durable replay diverged from accepted source")
   }
   row.Replayed=replay.q.current
  }
  // The index oracle is built only after the timed window.`],
  ['shift := 9613','shift := 37871'],
  ['shift = 10781','shift = 42751'],
  [`for pos:=range 4{
    arm:=(pair+pos)%4
    row:=loadedRebuild(t,seed,batches,qs,rate,arm%2==1,arm>=2)`,
   `for pos:=range 2{
    row:=loadedRebuild(t,seed,batches,qs,rate,true,false,(pair+pos)%2==1)`],
 ]);
}
