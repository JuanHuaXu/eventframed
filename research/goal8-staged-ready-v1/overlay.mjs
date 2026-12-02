import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let src=readFileSync(path,'utf8');
  for(const [from,to] of pairs){
    if(src.split(from).length!==2)throw new Error('Nonunique anchor in '+file+': '+from);
    src=src.replace(from,to);
  }
  writeFileSync(path,src);
}
edit('research_segmented_daemon.go',
  [' trace("verify-images")', ` stagedReady:=!create&&labStagedStartupEnabled()
 if stagedReady{
  if os.Getenv("EF_SKIP_PLACEMENT_RECOVERY")=="1"{return nil,errors.New("staged startup requires image reconciliation")}
  if err=o.labVerifyRestartAppend(ctx);err!=nil{return nil,err}
  trace("verify-append-for-ready")
 }
 trace("verify-images")`],
  ['if err:=labPlaceWaiting(ctx,o,r,publish,logger);err!=nil{', `repairCtx:=ctx
  if stagedReady{repairCtx=context.WithValue(ctx,labReadySlotKey{},true)}
  if err:=labPlaceWaiting(repairCtx,o,r,publish,logger);err!=nil{`],
  ['for steps:=0;;steps++ {\n  stepStart:=time.Now()', `for steps:=0;;steps++ {
  if onlyToSlot,_:=ctx.Value(labReadySlotKey{}).(bool);onlyToSlot {
   free,err:=o.labHasStartupSlot(ctx)
   if err!=nil{return err}
   if free{return nil}
  }
  stepStart:=time.Now()`],
  ['  if empty{return nil}', `  if empty {
   if onlyToSlot,_:=ctx.Value(labReadySlotKey{}).(bool);onlyToSlot {
    return errors.New("staged startup cannot establish a free admission slot")
   }
   return nil
  }`],
);
writeFileSync(dir+'scoped_append_staged_ready_lab.go', `package libravdbstore

import (
    "context"
    "encoding/json"
    "fmt"
    "os"
    "slices"
)

type labReadySlotKey struct{}

func labStagedStartupEnabled() bool {
    return os.Getenv("EF_LAB_STAGED_STARTUP")=="1" && labPhysicalCap()==8 && !labEarlyCredit
}

func (o *labOverlapOwner) labHasStartupSlot(ctx context.Context)(bool,error){
    o.mu.Lock()
    defer o.mu.Unlock()
    p,l,err:=o.labAdmissionCounts(ctx)
    return err==nil&&p<labPhysicalCap()&&l<labLogicalCap(),err
}

// Before opening admission, check the exact committed native records still
// reachable through the append view. Uncommitted intents remain invisible.
func (o *labOverlapOwner) labVerifyRestartAppend(ctx context.Context) error {
    p,_,err:=o.labAdmissionCounts(ctx)
    if err!=nil{return err}
    if p>labPhysicalCap(){return fmt.Errorf("restart exceeds append bound")}
    rows,err:=o.l.side.QueryContext(ctx,"SELECT id,request FROM lab_append_rows WHERE location='append' AND revision IS NOT NULL ORDER BY revision")
    if err!=nil{return err}
    defer rows.Close()
    for rows.Next(){
        var id,raw string
        if err=rows.Scan(&id,&raw);err!=nil{return err}
        if err=o.labVerifyRestartRow(ctx,id,raw);err!=nil{return fmt.Errorf("restart append verification for %q: %w",id,err)}
    }
    return rows.Err()
}

func (o *labOverlapOwner) labVerifyRestartRow(ctx context.Context,id,raw string) error {
    var in labCaptureIntent
    if err:=json.Unmarshal([]byte(raw),&in);err!=nil{return err}
    if id==""||in.Event.ID!=id||in.Event.TenantID!="a"||in.Event.AvailableAt.IsZero()||len(in.Event.Embedding)!=0||len(in.Vector)!=o.lane.config.Dimension{
        return fmt.Errorf("invalid committed intent")
    }
    collection,err:=o.lane.collection(ctx,"a")
    if err!=nil{return err}
    row,err:=collection.Get(ctx,id)
    if err!=nil{return err}
    saved,_:=row.Metadata["content_digest"].(string)
    digest,err:=receiptFingerprint(in)
    if err!=nil{return err}
    if digest!=saved||!slices.Equal(in.Vector,row.Vector){
        return fmt.Errorf("native digest or vector differs from committed intent")
    }
    actual,err:=decodeStoredEvent(row.Metadata,true)
    if err!=nil{return err}
    actualDigest,err:=receiptFingerprint(labCaptureIntent{Event:actual,Vector:row.Vector})
    if err!=nil{return err}
    if actualDigest!=digest{return fmt.Errorf("native payload differs from committed intent")}
    return nil
}
`);
edit('research_placement_degraded_test.go',
  ['  healthy()\n  ids:=make([]string,labPhysicalCap())', `  healthy()
  if recovering && os.Getenv("EF_STAGED_STARTUP_HARNESS")=="1"{
   if err:=labRestartWaitFile(ctx,filepath.Join(base,"first-capture-done"));err!=nil{t.Fatal(err)}
  }
  ids:=make([]string,labPhysicalCap())`],
  ['if recovering{requireMarker(q.Turn.ID,"retired")}else{requireMarker(q.Turn.ID,"append")}', `if recovering{
    if os.Getenv("EF_STAGED_STARTUP_HARNESS")=="1"{
     for{
      if loc,e:=marker(q.Turn.ID);e==nil&&loc=="retired"{break}
      select{case <-ctx.Done():t.Fatal("not retired after reopening",q.Turn.ID);case <-time.After(2*time.Millisecond):}
     }
    }
    requireMarker(q.Turn.ID,"retired")
   }else{requireMarker(q.Turn.ID,"append")}`],
);
edit('research_full_backlog_restart_test.go',
  ['"context"', '"context"\n "bytes"\n "database/sql"\n "encoding/json"\n "net/url"\n "github.com/JuanHuaXu/eventframed/internal/model"'],
  ['for i, n := range []int{4, 8, 8, 4} {\n\t\tt.Run(fmt.Sprintf("%d-%d", n, i), func(t *testing.T) { labFullBacklogRun(t, n) })',
   'for i, arm := range []string{"full","staged","staged","full","witness","corrupt"} {\n\t\tt.Run(fmt.Sprintf("%s-%d", arm, i), func(t *testing.T) { labFullBacklogRun(t, 8, arm) })'],
  ['func labFullBacklogRun(t *testing.T, n int)', 'func labFullBacklogRun(t *testing.T, n int, arm string)'],
  ['"EF_LAB_DEFER_IMAGE=1", "EF_LAB_NOTIFY_READY=1", "EF_LAB_RESTART_TRACE=1", "EF_CAPTURE_PRESSURE_TRACE=1")', `"EF_LAB_DEFER_IMAGE=1", "EF_LAB_NOTIFY_READY=1", "EF_LAB_RESTART_TRACE=1", "EF_CAPTURE_PRESSURE_TRACE=1","EF_STAGED_STARTUP_HARNESS=1")
   if arm!="full"{c.Env=append(c.Env,"EF_LAB_STAGED_STARTUP=1")}
   if arm=="witness"{c.Env=append(c.Env,"EF_PLACEMENT_CUT=startup-probe:unused","EF_PLACEMENT_REV=5","EF_TEMPLATE_BATCH_CUT=1")}`],
  ['\treplacement := command(true)', `    if arm=="corrupt"{
        dsn:=url.URL{Scheme:"file",Path:filepath.Join(root,"db","feedback.sqlite"),RawQuery:"mode=rw"}
        db,err:=sql.Open("sqlite",dsn.String())
        if err!=nil{t.Fatal(err)}
        result,err:=db.ExecContext(ctx,"UPDATE lab_append_rows SET request='{}' WHERE id='backlog-07'")
        if err!=nil{db.Close();t.Fatal(err)}
        changed,err:=result.RowsAffected()
        if closeErr:=db.Close();err!=nil||closeErr!=nil||changed!=1{t.Fatal("failed to corrupt one committed row",changed,err,closeErr)}
        raw,err:=command(true).CombinedOutput()
        if err==nil||!bytes.Contains(raw,[]byte("restart append verification"))||!bytes.Contains(raw,[]byte("invalid committed intent")){t.Fatal("corrupt committed row did not fail startup",err,string(raw))}
        if _,err=os.Stat(filepath.Join(root,"r"));!os.IsNotExist(err){t.Fatal("opened socket after corrupt committed append",err)}
        t.Log("STAGED_CORRUPTION refused_before_socket=true")
        return
    }
	replacement := command(true)`],
  ['\tif err = os.WriteFile(filepath.Join(root, "backlog-stop"), []byte("verified"), 0600);', `
    stamp:=time.Unix(1700003600,0).UTC()
    payload,err:=json.Marshal(model.CaptureTurnRequest{ProtocolVersion:model.ProtocolVersion,IdempotencyKey:"first-fresh",
        Turn:model.TurnCapture{ID:"first-fresh",TenantID:"a",SessionID:"first-fresh",Sequence:1,OccurredAt:stamp,ObservedAt:stamp,AvailableAt:stamp,
        UserText:"Where does the weather observer work?",AssistantText:"The hill station records the wind every morning."}})
    if err!=nil{t.Fatal(err)}
    capture,err:=http.NewRequestWithContext(ctx,"POST","http://lab/v1/turns:capture",bytes.NewReader(payload))
    if err!=nil{t.Fatal(err)}
    capture.Header.Set("Content-Type","application/json")
    response,err:=(&http.Client{Transport:transport,Timeout:2*time.Second}).Do(capture)
    if err!=nil{failLog(replacementLog);t.Fatal(err)}
    var ack model.ObserveResponse
    decodeErr:=json.NewDecoder(response.Body).Decode(&ack)
    response.Body.Close()
    firstAck:=time.Now()
    if response.StatusCode!=200||decodeErr!=nil||ack.Duplicate||ack.EventID!="first-fresh"{failLog(replacementLog);t.Fatal("no fresh ACK",response.StatusCode,decodeErr,ack)}
    if arm=="witness"{
        dsn:=url.URL{Scheme:"file",Path:filepath.Join(root,"db","feedback.sqlite"),RawQuery:"mode=ro&_pragma=busy_timeout(25)"}
        db,err:=sql.Open("sqlite",dsn.String())
        if err!=nil{t.Fatal(err)}
        var pending int
        err=db.QueryRowContext(ctx,"SELECT count(*) FROM lab_append_rows WHERE location='append' AND id LIKE 'backlog-%'").Scan(&pending)
        db.Close()
        if err!=nil||pending!=4{t.Fatal("no four-row verified remainder at fresh ACK",pending,err)}
        old,err:=os.ReadFile(filepath.Join(root,"backlog-contents"))
        if err!=nil{t.Fatal(err)}
        expected:=map[string]string{}
        if err=json.Unmarshal(old,&expected);err!=nil{t.Fatal(err)}
        fixed:=time.Unix(1700000000,0).UTC()
        for _,limit:=range []int{3,8}{
            cutoff:=fixed.Add(time.Duration(limit-1)*time.Second)
            recallBytes,err:=json.Marshal(model.RecallRequest{ProtocolVersion:model.ProtocolVersion,TenantID:"a",SessionID:"probe",
                Query:"water gauge inventory reservoir flow bridge test reading sluice",AsOf:cutoff,RecallK:16,PackK:8,TokenBudget:2000})
            if err!=nil{t.Fatal(err)}
            recall,err:=http.NewRequestWithContext(ctx,"POST","http://lab/v1/context:recall",bytes.NewReader(recallBytes))
            if err!=nil{t.Fatal(err)}
            recall.Header.Set("Content-Type","application/json")
            observed,err:=(&http.Client{Transport:transport,Timeout:time.Second}).Do(recall)
            if err!=nil{t.Fatal(err)}
            var packet model.ContextPacket
            decodeErr:=json.NewDecoder(observed.Body).Decode(&packet)
            observed.Body.Close()
            if observed.StatusCode!=200||decodeErr!=nil||len(packet.Candidates)!=limit||!packet.BayesianShadow.JournalDurable{t.Fatal("unexpected Recall in staged gap",limit,observed.StatusCode,decodeErr,len(packet.Candidates))}
            seen:=map[string]bool{}
            for _,item:=range packet.Candidates{
                row:=item.Event
                prior,ok:=expected[row.ID]
                if !ok||prior!=row.Content||row.AvailableAt.After(cutoff)||seen[row.ID]{t.Fatal("staged Recall escaped its cutoff or changed a payload",row.ID)}
                seen[row.ID]=true
            }
        }
        t.Log("STAGED_VISIBILITY pending=4 current=8 historical=3 fresh_ack=true")
        if err=os.WriteFile(filepath.Join(root,"db","cut-armed"),[]byte("release"),0600);err!=nil{t.Fatal(err)}
    }
    if err=os.WriteFile(filepath.Join(root,"first-capture-done"),[]byte("ack"),0600);err!=nil{t.Fatal(err)}
	if err = os.WriteFile(filepath.Join(root, "backlog-stop"), []byte("verified"), 0600);`],
  ['t.Logf("BACKLOG_RESTART rows=%d kill=SIGKILL bound_us=%d ready_us=%d", n,\n\t\tboundAt.Sub(exitAt).Microseconds(), endAt.Sub(exitAt).Microseconds())',
   `t.Logf("STAGED_RESTART arm=%s rows=%d kill=SIGKILL bound_us=%d ready_us=%d fresh_ack_us=%d", arm,n,
        boundAt.Sub(exitAt).Microseconds(),endAt.Sub(exitAt).Microseconds(),firstAck.Sub(exitAt).Microseconds())`],
);
