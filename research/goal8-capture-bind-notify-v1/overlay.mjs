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

edit('scoped_append_epochs_lab.go',[
  ['type labEpochRuntime struct {', `var labCaptureBindNotify=os.Getenv("EF_LAB_CAPTURE_BIND_NOTIFY")=="1"
const labCaptureWatchCap=8

// An empty gate permits a single publisher; interested Captures may also
// wait for their exact receipt without blocking behind an unrelated writer.
type labPublishGate struct{
 once sync.Once
 turn chan struct{}
}
func(g *labPublishGate) slot()chan struct{}{
 g.once.Do(func(){g.turn=make(chan struct{},1)})
 return g.turn
}
func(g *labPublishGate) Lock(){g.slot()<-struct{}{}}
func(g *labPublishGate) Unlock(){<-g.slot()}

func(r *labEpochRouter) watchCapture(w labCaptureCover)(chan struct{},error){
 r.mu.Lock()
 defer r.mu.Unlock()
 if r.stopping{return nil,errLabRouterStopped}
 if w.id==""||w.rev<=0||w.digest==""{return nil,nil}
 ready:=make(chan struct{})
 if r.current!=nil {
  for _,v:=range r.current.coverage{
   if v==w{close(ready);return ready,nil}
  }
 }
 if len(r.captureWatches)>=labCaptureWatchCap||r.captureWatches[w]!=nil{return nil,nil}
 if r.captureWatches==nil{r.captureWatches=make(map[labCaptureCover]chan struct{},labCaptureWatchCap)}
 r.captureWatches[w]=ready
 return ready,nil
}
func(r *labEpochRouter) unwatchCapture(w labCaptureCover,ready chan struct{}){
 r.mu.Lock()
 defer r.mu.Unlock()
 if r.captureWatches[w]==ready{delete(r.captureWatches,w)}
}
func(r *labEpochRouter) takeCaptureTurn(ctx context.Context,ready <-chan struct{})(bool,error){
 if err:=ctx.Err();err!=nil{return false,err}
 select{
 case <-ctx.Done():return false,ctx.Err()
 case <-ready:return false,ctx.Err()
 case r.publication.slot()<-struct{}{}:
  if err:=ctx.Err();err!=nil{r.publication.Unlock();return false,err}
  return true,nil
 }
}
func(r *labEpochRouter) captureStopped() bool{
 r.mu.Lock()
 defer r.mu.Unlock()
 return r.stopping
}

type labEpochRuntime struct {`],
  ['publication                                                     sync.Mutex', `publication                                                     labPublishGate
 captureWatches map[labCaptureCover]chan struct{}`],
  ['\tr.peak = max(r.peak, len(r.retired)+1)', `    if len(r.captureWatches)>0 {
      for _,w:=range coverage{
        if ready:=r.captureWatches[w];ready!=nil{delete(r.captureWatches,w);close(ready)}
      }
    }
\tr.peak = max(r.peak, len(r.retired)+1)`],
  ['\tr.stopping = true', `\tr.stopping = true
 for w,ready:=range r.captureWatches{delete(r.captureWatches,w);close(ready)}`],
  ['    r.publication.Lock()\n\tdefer r.publication.Unlock()', `    if labCaptureBindNotify&&hasCover{
      ready,err:=r.watchCapture(cover)
      if err!=nil{return model.Snapshot{},err}
      held,err:=r.takeCaptureTurn(ctx,ready)
      if ready!=nil{r.unwatchCapture(cover,ready)}
      if err!=nil{return model.Snapshot{},err}
      if !held {
        if s,ok:=reuse("notify");ok{profile.mark(0);return s,nil}
        if r.captureStopped(){return model.Snapshot{},errLabRouterStopped}
        // If the route advanced beyond the witness, publish normally.
        if _,err:=r.takeCaptureTurn(ctx,nil);err!=nil{return model.Snapshot{},err}
      }
    }else{
      r.publication.Lock()
    }
\tdefer r.publication.Unlock()`],
]);
edit('research_full_backlog_restart_test.go',[
  ['[]string{"control","reuse","reuse","control"}','[]string{"control","notify","notify","control"}'],
  ['   if arm=="reuse"{c.Env=append(c.Env,"EF_LAB_CAPTURE_VIEW_REUSE=1")}', `   c.Env=append(c.Env,"EF_LAB_CAPTURE_VIEW_REUSE=1")
   if arm=="notify"{c.Env=append(c.Env,"EF_LAB_CAPTURE_BIND_NOTIFY=1")}`],
]);
