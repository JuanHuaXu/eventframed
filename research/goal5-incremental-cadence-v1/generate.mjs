import assert from 'node:assert/strict';
import {builderModes} from '../goal5-incremental-build-v1/generate.mjs';

function edit(s,pairs){
 for(const [a,b] of pairs){
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
 }
 return s;
}
export function cadenceQueue(s){
 return edit(s,[
  ['type foldedQueue struct {','type foldedQueue struct {\n pendingSince,lastAccepted time.Time'],
  ['q.pending = offeredRevision{b.seq, due}',`
  q.lastAccepted=time.Now()
  if q.pending.seq==0{q.pendingSince=q.lastAccepted}
  q.pending=offeredRevision{b.seq,due}`],
  ['func (q *foldedQueue) take(allow bool) (offeredRevision, []Document, time.Time, bool) {',`
  func(q *foldedQueue) take(allow bool)(offeredRevision,[]Document,time.Time,bool){
   return q.takeAt(allow,false,time.Time{})
  }
  func (q *foldedQueue) takeAt(allow,cadence bool,now time.Time) (offeredRevision, []Document, time.Time, bool) {`],
  ['if !allow {','if !allow||cadence&&!rebuildReady(now,q.pendingSince,q.lastAccepted) {'],
  ['q.pending = offeredRevision{}','q.pending=offeredRevision{}\n q.pendingSince,q.lastAccepted=time.Time{},time.Time{}'],
 ]);
}

export function modes(base){
 return edit(builderModes(base),[
  ['Recorder, Builder string','Recorder, Builder string\n MaxMutationAgeUS int64'],
  ['rate int, hybrid, retain, lean bool','rate int, hybrid, retain, lean,cadence bool'],
  ['if lean{row.Builder="lean"}','if lean{row.Builder="lean"}\n if cadence{row.Builder="cadence"}'],
  ['pending, docs,cutoff,done:=queue.take(live<3)','pending,docs,cutoff,done:=queue.takeAt(live<3,cadence,time.Now())'],
  ['go func() {\n\t\tfor {\n\t\t\tlive := o.liveViews()', 'go func(){\n lastVisible:=0\n for{\n live:=o.liveViews()'],
  ['row.FinalAgeUS = time.Since(pending.due).Microseconds()',`
   now:=time.Now()
   row.FinalAgeUS=now.Sub(pending.due).Microseconds()
   for seq:=lastVisible+1;seq<=pending.seq;seq++{
    due:=offerStart.Add(time.Duration(65*seq)*gap)
    row.MaxMutationAgeUS=max(row.MaxMutationAgeUS,now.Sub(due).Microseconds())
   }
   lastVisible=pending.seq`],
  ['shift := 19801','shift := 29243'],
  ['shift = 22619','shift = 32771'],
  [`for pos:=range 2{
    row:=loadedRebuild(t,seed,batches,qs,rate,true,false,(pair+pos)%2==1)`,
   `for pos:=range 3{
    arm:=(pair+pos)%3
    row:=loadedRebuild(t,seed,batches,qs,rate,true,false,arm!=0,arm==2)`],
 ]);
}
