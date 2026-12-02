import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs) {
  const path=dir+file;
  let src=readFileSync(path,'utf8');
  for(const [a,b] of pairs){
    if(src.split(a).length!==2)throw new Error('Nonunique anchor in '+file+': '+a);
    src=src.replace(a,b);
  }
  writeFileSync(path,src);
}
edit('research_segmented_daemon.go',
  ['placementCtx,finishFault:=labInstallPairLoadFault(context.Background(),root,logger)', `placementCtx,finishFault:=labInstallPairLoadFault(context.Background(),root,logger)
  if os.Getenv("EF_LAB_SEAL_PIPELINE")=="1"{placementCtx=context.WithValue(placementCtx,labSealPipelineWorkerKey{},true)}`],
  ['publish func(context.Context)(model.Snapshot,error),logger *slog.Logger)error{\n start:=time.Now()', 'publish func(context.Context)(model.Snapshot,error),logger *slog.Logger)(retErr error){\n start:=time.Now()'],
  [' for steps:=0;;steps++ {', ` enabled,_:=parent.Value(labSealPipelineWorkerKey{}).(bool)
 if o.recoveryCompact&&enabled {
  pipeline:=&labSealPipeline{parent:ctx}
  defer func(){retErr=errors.Join(retErr,pipeline.close())}()
  ctx=context.WithValue(ctx,labSealPipelineKey{},pipeline)
 }
 for steps:=0;;steps++ {`],
  ['  mark("reclaim")\n  if labResumedReclaim', `  if pipeline,_:=ctx.Value(labSealPipelineKey{}).(*labSealPipeline);pipeline!=nil {
   if err=pipeline.start(o,rev+len(batch)-1);err!=nil{return false,rev,"prefetch",err}
  }
  mark("reclaim")
  if labResumedReclaim`],
);
edit('scoped_append_seal_batch_lab.go',
  [' staged, err := o.labOpenStagedImage(ctx,cfg)', ` adopted:=false
 if pipeline,_:=ctx.Value(labSealPipelineKey{}).(*labSealPipeline);pipeline!=nil {
  var err error
  adopted,err=pipeline.adopt(ctx,cfg.Path,sources)
  if err!=nil{return times,err}
 }
 sample.rows=len(sources)
 if adopted {
  sample.mark("adopt")
 } else {
 staged, err := o.labOpenStagedImage(ctx,cfg)`],
  [' sample.rows=len(sources)\n if err=labWriteImage', ' if err=labWriteImage'],
  ['\tsample.mark("close")\n sealed, err := Open(cfg)', '\tsample.mark("close")\n }\n sealed, err := Open(cfg)'],
);
edit('research_full_backlog_restart_test.go',
  ['{"hist-control","hist-lease","mixed-control","mixed-lease","mixed-lease","mixed-control","hist-lease","hist-control"}',
   '{"control","pipeline","pipeline","control"}'],
  ['if strings.HasSuffix(arm,"-lease"){c.Env=append(c.Env,"EF_LAB_CUTOFF_LEASE=1")}',
   'c.Env=append(c.Env,"EF_LAB_CUTOFF_LEASE=1")\n   if arm=="pipeline"{c.Env=append(c.Env,"EF_LAB_SEAL_PIPELINE=1")}'],
  ['if strings.HasPrefix(arm,"mixed-"){ctx=context.WithValue(ctx,labMixedCutoffKey{},true)}',
   'ctx=context.WithValue(ctx,labMixedCutoffKey{},true)'],
  [' "strings"',''],
);
writeFileSync(dir+'scoped_append_seal_pipeline_lab.go', `package libravdbstore

import(
    "context"
    "errors"
    "fmt"
    "os"
    "slices"
    "time"

    "github.com/JuanHuaXu/eventframed/internal/store"
)

type labSealPipelineKey struct{}
type labSealPipelineWorkerKey struct{}
type labSealPreparation struct {
    cancel context.CancelFunc
    done chan struct{}
    ids []string
    first int
    path string
    owned bool
    sources []labBatchSource
    err error
}

// The placement worker owns pending. At most one private image can be in
// flight, and its native handle is closed before the worker can adopt it.
type labSealPipeline struct{
    parent context.Context
    pending *labSealPreparation
}
func(p *labSealPipeline)close()error{
    if p.pending!=nil {
        err:=p.pending.release()
        p.pending=nil
        return err
    }
    return nil
}
func(task *labSealPreparation)release()error{
    task.cancel()
    <-task.done
    if task.owned {
        if err:=os.Remove(task.path);err!=nil&&!os.IsNotExist(err){return err}
    }
    return nil
}

func(p *labSealPipeline)start(o *labOverlapOwner,through int)error{
    if err:=p.close();err!=nil{return err}
    // The far-negative range is reserved here for this finite lab fixture.
    // A killed worker's image remains outside the manifest; reconciliation
    // quarantines it using the existing immutable-image naming rule.
    if through<1||through>=999999{return nil}
    ctx,cancel:=context.WithTimeout(p.parent,250*time.Millisecond)
    rows,err:=o.l.side.QueryContext(ctx,"SELECT id,revision FROM lab_append_rows WHERE location='append' AND revision>? ORDER BY revision LIMIT 4",through)
    if err!=nil{cancel();return nil}
    var ids []string
    for rows.Next(){
        var id string
        var revision int
        if err=rows.Scan(&id,&revision);err!=nil||id==""||revision!=through+1+len(ids){break}
        ids=append(ids,id)
    }
    if err==nil{err=rows.Err()}
    if e:=rows.Close();err==nil{err=e}
    if err!=nil||(len(ids)!=2&&len(ids)!=4){cancel();return nil}
    task:=&labSealPreparation{cancel:cancel,done:make(chan struct{}),ids:ids,first:through+1,
        path:o.generationPath(-1000000-(through+1))}
    p.pending=task
    fmt.Fprintf(os.Stderr,"LAB_SEAL_PREP start %d %d\\n",task.first,len(ids))
    go func(){defer close(task.done);task.err=task.build(ctx,o)}()
    return nil
}
func(task *labSealPreparation)build(ctx context.Context,o *labOverlapOwner)error{
    events,err:=o.lane.GetEventsWithVectors(ctx,"a",task.ids,labRetireBound)
    if err!=nil{return err}
    if len(events)!=len(task.ids){return store.ErrStaleSnapshot}
    for i,event:=range events{
        if event.ID!=task.ids[i]||event.TenantID!="a"{return store.ErrStaleSnapshot}
        digest,err:=receiptFingerprint(event)
        if err!=nil{return err}
        task.sources=append(task.sources,labBatchSource{event.ID,task.first+i,digest,event})
    }
    cfg:=o.l.corpus.config
    cfg.Path=task.path
    if _,err=os.Lstat(task.path);!os.IsNotExist(err){return store.ErrStaleSnapshot}
    task.owned=true
    dst,err:=o.labOpenStagedImage(ctx,cfg)
    if err!=nil{return err}
    err=labWriteImage(ctx,dst,task.sources)
    closeErr:=dst.Close()
    if err!=nil{return err}
    return closeErr
}
func(p *labSealPipeline)adopt(ctx context.Context,path string,sources []labBatchSource)(used bool,retErr error){
    task:=p.pending
    if task==nil{return false,nil}
    p.pending=nil
    defer func(){retErr=errors.Join(retErr,task.release())}()
    ids:=make([]string,len(sources))
    for i,source:=range sources{ids[i]=source.id}
    if len(sources)==0||task.first!=sources[0].rev||!slices.Equal(ids,task.ids){
        fmt.Fprintf(os.Stderr,"LAB_SEAL_PREP miss %d %d\\n",task.first,len(task.ids))
        return false,nil
    }
    select{case <-ctx.Done():return false,ctx.Err();case <-task.done:}
    if task.err!=nil||len(task.sources)!=len(sources){
        fmt.Fprintf(os.Stderr,"LAB_SEAL_PREP miss %d %d\\n",task.first,len(task.ids))
        return false,nil
    }
    for i,s:=range sources{
        if task.sources[i].id!=s.id||task.sources[i].rev!=s.rev||task.sources[i].fp!=s.fp{
            fmt.Fprintf(os.Stderr,"LAB_SEAL_PREP miss %d %d\\n",task.first,len(task.ids))
            return false,nil
        }
    }
    // Both names are in the same isolated directory. Link atomically and
    // refuse replacement of an existing destination. The ordinary path
    // will reopen and verify the new link before manifest publication.
    if err:=os.Link(task.path,path);err!=nil{return false,err}
    fmt.Fprintf(os.Stderr,"LAB_SEAL_PREP adopt %d %d\\n",task.first,len(task.ids))
    return true,nil
}
`);
