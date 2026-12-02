import {readFileSync,writeFileSync} from 'node:fs';

const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [from,to] of pairs){
    if(s.split(from).length!==2)throw Error('Nonunique anchor in '+file+': '+from);
    s=s.replace(from,to);
  }
  writeFileSync(path,s);
}

edit('research_segmented_daemon.go',
  [' stage="locate"',` stepAt:=labWorkerNow()
 defer func(){labWorkerFinish("step",stage,rev,stepAt)}()
 phaseAt:=stepAt
 phase:="locate"
 defer func(){labWorkerFinish("phase",phase,rev,phaseAt)}()
 stage="locate"`],
  [' mark:=func(next string){tick(stage);stage=next}',` workerPhase:=func(next string){
  at:=labWorkerNow()
  labWorkerRecord("phase",phase,rev,phaseAt,at)
  phaseAt,phase=at,next
 }
 mark:=func(next string){
  workerPhase(next)
  tick(stage);stage=next
 }`],
  ['  if loc=="main"{return false,rev,"resume-reclaim",wait(func()error{return o.labReclaimAndSignal(ctx,id)})}',`  if loc=="main"{
   workerPhase("resume-reclaim")
   return false,rev,"resume-reclaim",wait(func()error{return o.labReclaimAndSignal(ctx,id)})
  }`],
  ['  pipeline,_:=ctx.Value(labSealPipelineKey{}).(*labSealPipeline)', '  workerPhase("prefetch")\n  pipeline,_:=ctx.Value(labSealPipelineKey{}).(*labSealPipeline)'],
  ['  if o.recoveryCompact{\n   after,_,e:=o.labListRetired(ctx)', '  workerPhase("post-reclaim")\n  if o.recoveryCompact{\n   after,_,e:=o.labListRetired(ctx)'],
);

edit('research_reclaim_pair.go',
  [' o.mu.Lock()\n defer o.mu.Unlock()\n stamp(0)',` ownerStart:=labWorkerNow()
 o.mu.Lock()
 heldAt:=labWorkerNow()
 defer func(){
  end:=labWorkerNow()
  o.mu.Unlock()
  labWorkerRecord("pair","owner-queue",rev,ownerStart,heldAt)
  labWorkerRecord("pair","owner-held",rev,heldAt,end)
 }()
 stamp(0)`],
  ['  if err:=o.lane.labDeleteAppendPair(deleteCtx,ids);err!=nil{return err}\n  stamp(3)',`  deleteAt:=labWorkerNow()
  deleteErr:=o.lane.labDeleteAppendPair(deleteCtx,ids)
  labWorkerFinish("pair","native-delete",rev,deleteAt)
  if deleteErr!=nil{return deleteErr}
  stamp(3)`],
  [' err=tx.Commit()\n stamp(5)',` commitAt:=labWorkerNow()
 err=tx.Commit()
 labWorkerFinish("pair","marker-commit",rev,commitAt)
 stamp(5)`],
);

edit('research_placement_degraded_test.go',
  ['            if labSlotEvents!=nil{',`            for len(labWorkerSpans)>0 {
                row:=<-labWorkerSpans
                fmt.Fprintf(os.Stderr,"LAB_WORKER_SPAN %s %s %d %d %d\\n",
                    row.kind,row.label,row.rev,row.start,row.end)
            }
            if labSlotEvents!=nil{`],
);

writeFileSync(dir+'scoped_append_worker_trace_lab.go',`package libravdbstore

import "os"

type labWorkerSpan struct {
 kind,label string
 rev int
 start,end int64
}

var labWorkerSpans=func()chan labWorkerSpan{
 if os.Getenv("EF_LAB_CAPTURE_OFFER_TRACE")!="1"{return nil}
 return make(chan labWorkerSpan,16384)
}()

func labWorkerNow()int64{
 if labWorkerSpans==nil{return 0}
 return labSlotNow()
}

func labWorkerRecord(kind,label string,rev int,start,end int64){
 if start==0{return}
 select{
 case labWorkerSpans<-labWorkerSpan{kind,label,rev,start,end}:
 default: panic("worker trace overflow")
 }
}

func labWorkerFinish(kind,label string,rev int,start int64){
 labWorkerRecord(kind,label,rev,start,labWorkerNow())
}
`);
