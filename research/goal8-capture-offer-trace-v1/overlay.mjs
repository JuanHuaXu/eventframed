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

edit('research_learning_trace.go',[
  [' ID string',' ID string\n HandlerUS, AdmissionUS, AttemptUS, Attempts, CommitAtUS, PublishQueueUS, PublishOwnerUS int64\n Committed bool\n captureStarted time.Time'],
]);
edit('research_capacity_wait.go',[
  [' w:=o.capacityWait\n if w==nil', ` tr:=labTraceFrom(ctx)
 attempt:=func()(int,bool,error){
  if tr==nil{return o.captureContract(ctx,in,digest)}
  tr.Attempts++
  start:=time.Now()
  rev,dup,err:=o.captureContract(ctx,in,digest)
  tr.AttemptUS+=time.Since(start).Microseconds()
  return rev,dup,err
 }
 w:=o.capacityWait
 if w==nil`],
  ['if w==nil{return o.captureContract(ctx,in,digest)}','if w==nil{return attempt()}'],
  ['\n rev,dup,err=o.captureContract(ctx,in,digest)','\n rev,dup,err=attempt()'],
  ['\n  rev,dup,err=o.captureContract(ctx,in,digest)','\n  rev,dup,err=attempt()'],
]);
edit('research_segmented_daemon.go',[
  [' rev,dup,err:=func()', ' trace:=labTraceFrom(ctx)\n admission:=labTraceTime(trace)\n rev,dup,err:=func()'],
  [' if err!=nil{return store.PutResult{},err}\n trace:=labTraceFrom(ctx)', ` if trace!=nil{
  at:=time.Now()
  trace.AdmissionUS=at.Sub(admission).Microseconds()
  trace.Committed=err==nil&&rev>0&&!dup
  if trace.Committed&&!trace.captureStarted.IsZero(){trace.CommitAtUS=at.Sub(trace.captureStarted).Microseconds()}
 }
 if err!=nil{return store.PutResult{},err}`],
]);
edit('scoped_append_epochs_lab.go',[
  ['    if s,ok:=reuse("before");ok{return s,nil}', `    trace:=labTraceFrom(ctx)
    queued:=labTraceTime(trace)
    if s,ok:=reuse("before");ok{return s,nil}`],
  ['\tdefer r.publication.Unlock()\n    profile.mark(0)', '\tdefer r.publication.Unlock()\n    if trace!=nil{trace.PublishQueueUS=time.Since(queued).Microseconds()}\n    profile.mark(0)'],
]);
edit('scoped_append_reclaim_lab.go',[
  ['\to.mu.Lock()\n\tdefer o.mu.Unlock()\n\tw, err := o.viewLocked(ctx)', `    trace:=labTraceFrom(ctx)
    started:=labTraceTime(trace)
\to.mu.Lock()
\tdefer o.mu.Unlock()
    if trace!=nil{trace.PublishOwnerUS=time.Since(started).Microseconds()}
\tw, err := o.viewLocked(ctx)`],
]);
edit('research_mixed_recovery_test.go',[
  ['type labCaptureWaveKey struct{}','type labCaptureWaveKey struct{}\ntype labCaptureTraceOfferKey struct{}'],
  ['ElapsedUS int64', 'ElapsedUS, SendUS int64'],
  ['s.Status,raw,_,err=wire(ctx,"POST","/v1/turns:capture",raw)', `s.SendUS=time.Since(due).Microseconds()
            s.Status,raw,_,err=wire(context.WithValue(ctx,labCaptureTraceOfferKey{},id),"POST","/v1/turns:capture",raw)`],
]);
edit('research_staged_mixed_traffic_test.go',[
  ['req.Header.Set("Content-Type", "application/json")', `req.Header.Set("Content-Type", "application/json")
        if id,ok:=ctx.Value(labCaptureTraceOfferKey{}).(string);ok{
            req.Header.Set("X-Lab-Capture-Offer",id)
        }`],
]);
edit('research_placement_degraded_test.go',[
  ['  srv := &http.Server{Handler:', `  var captureRows chan labLearningTrace
  if os.Getenv("EF_LAB_CAPTURE_OFFER_TRACE")=="1"{captureRows=make(chan labLearningTrace,2*labRecoveryCaptures)}
  srv := &http.Server{Handler:`],
  ['   d.Handler.ServeHTTP(w,r)', `   if id:=r.Header.Get("X-Lab-Capture-Offer");captureRows!=nil&&r.URL.Path=="/v1/turns:capture"&&id!=""{
    row:=labLearningTrace{ID:id,captureStarted:time.Now()}
    d.Handler.ServeHTTP(w,r.WithContext(context.WithValue(r.Context(),labLearningTraceKey{},&row)))
    row.HandlerUS=time.Since(row.captureStarted).Microseconds()
    select{case captureRows<-row:default:panic("Capture trace buffer overflow")}
    return
   }
   d.Handler.ServeHTTP(w,r)`],
  ['\t\t\ttr.CloseIdleConnections()\n\t\t\treturn d.Close(stop)', `            if captureRows!=nil {
                close(captureRows)
                for row:=range captureRows{
                    raw,err:=json.Marshal(row)
                    if err!=nil{return err}
                    fmt.Fprintf(os.Stderr,"LAB_CAPTURE_OFFER_PHASE %s\\n",raw)
                }
            }
\t\t\ttr.CloseIdleConnections()
\t\t\treturn d.Close(stop)`],
]);
edit('research_full_backlog_restart_test.go',[
  ['[]string{"control","notify","notify","control"}','[]string{"control","trace","trace","control"}'],
  ['   if arm=="notify"{c.Env=append(c.Env,"EF_LAB_CAPTURE_BIND_NOTIFY=1")}', `   c.Env=append(c.Env,"EF_LAB_CAPTURE_BIND_NOTIFY=0","EF_LAB_CAPTURE_OFFER_TRACE=0")
   if arm=="trace"{c.Env=append(c.Env,"EF_LAB_CAPTURE_OFFER_TRACE=1")}`],
]);
