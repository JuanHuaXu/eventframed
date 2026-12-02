import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,...changes){
  const path='internal/'+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(path,s);
}
const store='store/libravdbstore/';
edit(store+'research_staged_mixed_traffic_test.go',
  ['"encoding/json"','"encoding/json"\n "fmt"'],
  ['type labMixedCutoffKey struct{}','type labMixedCutoffKey struct{}\ntype labRecallTraceOfferKey struct{}'],
  ['req.Header.Set("Content-Type", "application/json")',`req.Header.Set("Content-Type", "application/json")
        if id,ok:=ctx.Value(labRecallTraceOfferKey{}).(string);ok{
            req.Header.Set("X-Lab-Recall-Offer",id)
        }`],
  ['code, body, _, err := wire(ctx, "POST", "/v1/context:recall", body)',`wave:="first"
            if resumed,_:=ctx.Value(labCaptureWaveKey{}).(bool);resumed{wave="resumed"}
            offerCtx:=context.WithValue(ctx,labRecallTraceOfferKey{},fmt.Sprintf("%s-%03d",wave,i))
            code, body, _, err := wire(offerCtx, "POST", "/v1/context:recall", body)`],
);
edit(store+'research_placement_degraded_test.go',
  ['"context"',`"context"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"`],
  ['  srv := &http.Server{Handler:',`  type recallOfferTrace struct{ ID string; HandlerUS int64; Phases map[string]int64 }
  var recallRows chan recallOfferTrace
  if os.Getenv("EF_LAB_RECALL_OFFER_TRACE")=="1"{recallRows=make(chan recallOfferTrace,800)}
  srv := &http.Server{Handler:`],
  ['   d.Handler.ServeHTTP(w,r)',`   if id:=r.Header.Get("X-Lab-Recall-Offer");recallRows!=nil&&r.URL.Path=="/v1/context:recall"&&id!=""{
    start:=time.Now()
    ctx,phases:=scopedprobe.Attach(r.Context())
    d.Handler.ServeHTTP(w,r.WithContext(ctx))
    row:=recallOfferTrace{id,time.Since(start).Microseconds(),phases}
    select{case recallRows<-row:default:panic("Recall trace buffer full")}
    return
   }
   d.Handler.ServeHTTP(w,r)`],
  ['\t\t\ttr.CloseIdleConnections()\n\t\t\treturn d.Close(stop)',`            if recallRows!=nil{
                close(recallRows)
                for row:=range recallRows{
                    raw,err:=json.Marshal(row)
                    if err!=nil{return err}
                    fmt.Fprintf(os.Stderr,"LAB_RECALL_OFFER_PHASE %s\\n",raw)
                }
            }
\t\t\ttr.CloseIdleConnections()
\t\t\treturn d.Close(stop)`],
);
edit(store+'research_full_backlog_restart_test.go',
  ['   c.Env=append(c.Env,"EF_LAB_CAPTURE_VIEW_REUSE=1")', '   c.Env=append(c.Env,"EF_LAB_CAPTURE_VIEW_REUSE=1","EF_LAB_RECALL_OFFER_TRACE=1")'],
);
edit(store+'research_segmented_daemon.go',
  [' "context"',` "context"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"`],
  ['handler:=http.HandlerFunc(func(w http.ResponseWriter,q *http.Request){\n  archiveFence.RLock()',`handler:=http.HandlerFunc(func(w http.ResponseWriter,q *http.Request){
  archiveWait:=scopedprobe.Start(q.Context(),"archive_gate")
  archiveFence.RLock()
  archiveWait()`],
  ['    gateAt:=labTraceTime(trace)\n    learnGate.RLock()',`    gateAt:=labTraceTime(trace)
    learnWait:=scopedprobe.Start(q.Context(),"learning_gate")
    learnGate.RLock()
    learnWait()`],
);
edit(store+'scoped_append_epochs_lab.go',
  ['"context"',`"context"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"`],
  ['\tif t != nil {\n\t\tt.StartUS = t.Probe.at()\n\t}\n\tr.mu.Lock()',`\tif t != nil {
\t\tt.StartUS = t.Probe.at()
\t}
    routeWait:=scopedprobe.Start(ctx,"route_enter_wait")
\tr.mu.Lock()
    routeWait()
    routeHold:=scopedprobe.Start(ctx,"route_enter_hold")`],
  ['\tif e == nil {\n\t\tr.mu.Unlock()', '\tif e == nil {\n        routeHold()\n\t\tr.mu.Unlock()'],
  ['\tr.mu.Unlock()\n\tdefer func() {\n   r.mu.Lock()\n   e.refs--',`    routeHold()
\tr.mu.Unlock()
\tdefer func() {
   exitWait:=scopedprobe.Start(ctx,"route_exit_wait")
   r.mu.Lock()
   exitWait()
   exitHold:=scopedprobe.Start(ctx,"route_exit_hold")
   e.refs--`],
  ['   r.mu.Unlock()\n   if labCutoffPinTrace{fmt.Fprintf(os.Stderr,"LAB_CUTOFF_ROUTE', '   exitHold()\n   r.mu.Unlock()\n   diag:=scopedprobe.Start(ctx,"route_diag")\n   defer diag()\n   if labCutoffPinTrace{fmt.Fprintf(os.Stderr,"LAB_CUTOFF_ROUTE'],
  ['\treturn e.runtime.Recall(ctx, q)','    serviceTime:=scopedprobe.Start(ctx,"service")\n    defer serviceTime()\n\treturn e.runtime.Recall(ctx, q)'],
);
edit(store+'scoped_append_native_rank_lab.go',
  ['"context"',`"context"\n "github.com/JuanHuaXu/eventframed/internal/scopedprobe"`],
  ['\t\trows, err := s.Search(ctx, tenant, v, cutoff, k)','        frozen:=scopedprobe.Start(ctx,"frozen_search")\n\t\trows, err := s.Search(ctx, tenant, v, cutoff, k)\n        frozen()'],
  ['\ttail, err := w.appendLane.Search(ctx, tenant, v, cutoff, labPhysicalCap()+1)','    appendTime:=scopedprobe.Start(ctx,"append_search")\n\ttail, err := w.appendLane.Search(ctx, tenant, v, cutoff, labPhysicalCap()+1)\n    appendTime()'],
);
edit(store+'scoped_single_lab_extracted.go',
  ['\ttx, err := l.side.BeginTx(ctx, nil)\n\tif err != nil {\n\t\treturn store.LabTraceRecallJournal("split-begin",err)', '\tbeginTime:=scopedprobe.Start(ctx,"sqlite_begin")\n\ttx, err := l.side.BeginTx(ctx, nil)\n    beginTime()\n\tif err != nil {\n\t\treturn store.LabTraceRecallJournal("split-begin",err)'],
  ['\tresult, err := tx.ExecContext(ctx, "INSERT OR IGNORE INTO receipt_scopes(tenant,journal,scope,fingerprint,payload) VALUES (?,?,?,?,?)", j.TenantID, j.ID, scope, digest, string(payload))', '\tinsertTime:=scopedprobe.Start(ctx,"sqlite_insert")\n\tresult, err := tx.ExecContext(ctx, "INSERT OR IGNORE INTO receipt_scopes(tenant,journal,scope,fingerprint,payload) VALUES (?,?,?,?,?)", j.TenantID, j.ID, scope, digest, string(payload))\n    insertTime()'],
  ['\tif err := tx.Commit(); err != nil {\n\t\treturn store.LabTraceRecallJournal("split-commit",err)', '\tcommitTime:=scopedprobe.Start(ctx,"sqlite_commit")\n\terr=tx.Commit()\n    commitTime()\n\tif err != nil {\n\t\treturn store.LabTraceRecallJournal("split-commit",err)'],
);
edit('service/service.go',
  ['\ts.nominateBackgroundFuzz(ctx, request, queryDigest, vector, candidates, packet)', '\tauditAdmission:=scopedprobe.Start(ctx,"audit_admission")\n\ts.nominateBackgroundFuzz(ctx, request, queryDigest, vector, candidates, packet)\n    auditAdmission()'],
);
