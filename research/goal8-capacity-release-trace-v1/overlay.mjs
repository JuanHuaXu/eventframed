import {readFileSync, writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,changes){
  let s=readFileSync(dir+file,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(dir+file,s);
}

writeFileSync(dir+'research_capacity_release_trace.go',`package libravdbstore

import ("os";"time")

type labSlotCheck struct{
 AtNS int64
 Physical, Logical, PhysicalCap, LogicalCap int
}
type labSlotEvent struct{
 Kind string
 AtNS int64
 Count int
}
var labSlotOrigin=time.Now()
var labSlotEvents=func() chan labSlotEvent{
 if os.Getenv("EF_LAB_CAPTURE_OFFER_TRACE")!="1"{return nil}
 return make(chan labSlotEvent,2048)
}()
func labSlotNow()int64{return time.Since(labSlotOrigin).Nanoseconds()}
func labSlotRecord(kind string,n int){
 if labSlotEvents==nil{return}
 select{case labSlotEvents<-labSlotEvent{kind,labSlotNow(),n}:default:panic("capacity trace overflow")}
}
`);
edit('research_learning_trace.go',[
  [' Committed bool',' Committed bool\n StartedNS, AdmissionEndNS int64\n SlotChecks []labSlotCheck\n SlotWakes []int64'],
]);
edit('research_segmented_daemon.go',[
  ['  trace.AdmissionUS=at.Sub(admission).Microseconds()', '  trace.AdmissionUS=at.Sub(admission).Microseconds()\n  trace.AdmissionEndNS=at.Sub(labSlotOrigin).Nanoseconds()'],
]);
edit('scoped_append_overlap_lab.go',[
  ['\t\tif physical >= labPhysicalCap() || logical >= labLogicalCap() {', `        if trace!=nil{
            if len(trace.SlotChecks)>=64{panic("Capture capacity-check trace overflow")}
            trace.SlotChecks=append(trace.SlotChecks,labSlotCheck{labSlotNow(),physical,logical,labPhysicalCap(),labLogicalCap()})
        }
\t\tif physical >= labPhysicalCap() || logical >= labLogicalCap() {`],
]);
edit('research_capacity_wait.go',[
  ['func(w *labCapacityWait) reclaimed(){','func(w *labCapacityWait) reclaimed(){w.signal("wake")}\nfunc(w *labCapacityWait) signal(kind string){'],
  [' close(w.available)\n w.available=make(chan struct{})',' labSlotRecord(kind,len(w.waiters))\n close(w.available)\n w.available=make(chan struct{})'],
  ['  case <-changed:\n  }', `  case <-changed:
   if tr!=nil{
    if len(tr.SlotWakes)>=64{panic("Capture wake trace overflow")}
    tr.SlotWakes=append(tr.SlotWakes,labSlotNow())
   }
  }`],
]);
edit('scoped_append_credit_lab.go',[
  ['o.capacityWait.reclaimed()', 'o.capacityWait.signal("credit")'],
]);
edit('research_reclaim_pair.go',[
  [' if err!=nil{return err}\n if len(ids)==4{labCut', ' if err!=nil{return err}\n labSlotRecord("marker",len(ids))\n if len(ids)==4{labCut'],
]);
edit('scoped_append_reclaim_lab.go',[
  [`r, err := o.l.side.ExecContext(ctx, "UPDATE lab_append_rows SET location='retired' WHERE id=? AND location='main' AND source_digest=?", id, digest)
\tif err != nil {
\t\treturn err
\t}
\tif updated, err := r.RowsAffected(); err != nil || updated != 1 {
\t\treturn store.ErrStaleSnapshot
\t}
\treturn nil`, `r, err := o.l.side.ExecContext(ctx, "UPDATE lab_append_rows SET location='retired' WHERE id=? AND location='main' AND source_digest=?", id, digest)
    if err != nil {
        return err
    }
    if updated, err := r.RowsAffected(); err != nil || updated != 1 {
        return store.ErrStaleSnapshot
    }
    labSlotRecord("marker",1)
    return nil`],
]);
edit('research_placement_degraded_test.go',[
  ['row:=labLearningTrace{ID:id,captureStarted:time.Now()}', 'row:=labLearningTrace{ID:id,captureStarted:time.Now()}\n    row.StartedNS=row.captureStarted.Sub(labSlotOrigin).Nanoseconds()'],
  ['\t\t\treturn d.Close(stop)', `            err:=d.Close(stop)
            if labSlotEvents!=nil{
                for len(labSlotEvents)>0 {
                    row:=<-labSlotEvents
                    raw,encErr:=json.Marshal(row)
                    if encErr!=nil{return encErr}
                    fmt.Fprintf(os.Stderr,"LAB_CAPACITY_RELEASE %s\\n",raw)
                }
            }
\t\t\treturn err`],
]);
