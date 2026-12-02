import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...changes){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a);
    s=s.replace(a,b);
  }
  writeFileSync(path,s);
}
edit('scoped_append_seal_pipeline_lab.go',
  ['func(p *labSealPipeline)close()error{', `// Capacity waiters are a scheduling hint, not an admission permit.
func(p *labSealPipeline)deferIfWaiting(w *labCapacityWait) int{
    if w==nil{return 0}
    waiters:=len(w.waiters)
    if waiters>0&&p.pending!=nil{p.pending.cancel()}
    return waiters
}
func(p *labSealPipeline)close()error{`],
);
edit('research_segmented_daemon.go',
  ['  if pipeline,_:=ctx.Value(labSealPipelineKey{}).(*labSealPipeline);pipeline!=nil {\n   if err=pipeline.start(o,rev+len(batch)-1);err!=nil{return false,rev,"prefetch",err}\n  }', `  pipeline,_:=ctx.Value(labSealPipelineKey{}).(*labSealPipeline)
  deferredPrefetch:=false
  if pipeline!=nil {
   if os.Getenv("EF_LAB_RETIRE_FIRST")=="1"{
    if waiting:=pipeline.deferIfWaiting(o.capacityWait);waiting>0{
     deferredPrefetch=true
     fmt.Fprintf(os.Stderr,"LAB_SEAL_PRESSURE %d %d %d\\n",time.Now().UnixNano(),rev,waiting)
    }
   }
   if !deferredPrefetch{
    if err=pipeline.start(o,rev+len(batch)-1);err!=nil{return false,rev,"prefetch",err}
   }
  }`],
  ['  *rowsPlaced=len(batch)\n return false,rev,stage,nil', `  if deferredPrefetch{
   mark("prefetch-cleanup")
   if err=pipeline.close();err!=nil{return false,rev,stage,err}
  }
  *rowsPlaced=len(batch)
 return false,rev,stage,nil`],
);
edit('research_full_backlog_restart_test.go',
  ['[]string{"control","required","required","control"}','[]string{"control","retire","retire","control"}'],
  ['        c.Env=append(c.Env,"EF_LAB_REQUIRED_RAGGED=0")\n        if arm=="required"{c.Env=append(c.Env,"EF_LAB_REQUIRED_RAGGED=1")}','        c.Env=append(c.Env,"EF_LAB_REQUIRED_RAGGED=1","EF_LAB_RETIRE_FIRST=0")\n        if arm=="retire"{c.Env=append(c.Env,"EF_LAB_RETIRE_FIRST=1")}'],
);
