import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,f){
  let s=readFileSync(file,'utf8');
  f((a,b)=>{assert.equal(s.split(a).length,2,file+': '+a);s=s.replace(a,()=>b);});
  writeFileSync(file,s);
}
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const a=String.raw`node "$bootStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`node "$checkpointStudy/overlay.mjs" apply\ncp "$pairStudy/pair.go.txt" "$st/research_daemon_graph_pair.go"\ncp "$checkpointStudy/checkpoint_test.go.txt" "$st/research_native_checkpoint_test.go"\ngofmt -w internal/journalgen "$st"\nexport GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4\ngo mod edit -replace=github.com/xDarkicex/libravdb=./libra -replace=modernc.org/sqlite=./sqlite -replace=modernc.org/libc=./libc\ngo test -mod=readonly -race -count=1 -v -run "^TestResearchNativeCheckpoint$" ./internal/store/libravdbstore > "$out/checkpoint-controls.txt"\n`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('libra/internal/storage/singlefile/engine.go',one=>{
    const a='func (e *Engine) checkpointLocked() error {';
    one(a,`func (e *Engine) ResearchExplicitCheckpoint(ctx context.Context, interrupted bool) error {
 e.mu.Lock()
 defer e.mu.Unlock()
 if err:=ctx.Err();err!=nil{return err}
 if e.closed.Load(){return fmt.Errorf("checkpoint of closed engine")}
 if interrupted {
  original:=e.checkpointWriteFn
  defer func(){e.checkpointWriteFn=original}()
  e.checkpointWriteFn=func(offset int64,data []byte)(int,error){
   if offset==pageSize||offset==2*pageSize{return 0,fmt.Errorf("lab checkpoint interrupted before authority")}
   return e.file.WriteAt(data,offset)
  }
 }
 return e.checkpointLocked()
}

`+a);
  });
  edit('libra/libravdb/database.go',one=>{
    const a='func (db *Database) Vacuum(ctx context.Context) error {';
    one(a,`func (db *Database) ResearchExplicitCheckpoint(ctx context.Context, interrupted bool) error {
 db.mu.RLock()
 defer db.mu.RUnlock()
 if db.closed{return ErrDatabaseClosed}
 if v,ok:=db.storage.(interface{ResearchExplicitCheckpoint(context.Context,bool)error});ok{
  return v.ResearchExplicitCheckpoint(ctx,interrupted)
 }
 return fmt.Errorf("native checkpoint unavailable")
}

`+a);
  });
  edit('internal/store/libravdbstore/store.go',one=>{
    const a='func (s *Store) Compact(ctx context.Context) error {';
    one(a,`func (s *Store) ResearchNativeCheckpoint(ctx context.Context, enabled bool)(model.Snapshot,error){
 s.writeMu.Lock()
 defer s.writeMu.Unlock()
 if enabled{
  if err:=s.db.ResearchExplicitCheckpoint(ctx,false);err!=nil{return model.Snapshot{},err}
 }
 return s.snapshot,nil
}

`+a);
  });
  edit('internal/service/service.go',one=>{
    const a='func (s *Service) Compact(ctx context.Context) (model.MaintenanceResponse, error) {';
    one(a,`func (s *Service) ResearchNativeCheckpoint(ctx context.Context,enabled bool)(model.Snapshot,error){
 cs,ok:=s.store.(interface{ResearchNativeCheckpoint(context.Context,bool)(model.Snapshot,error)})
 if !ok{return model.Snapshot{},errors.New("native checkpoint unavailable")}
 return cs.ResearchNativeCheckpoint(ctx,enabled)
}

`+a);
  });
  edit('internal/api/server.go',one=>{
    const a='response, err := s.service.Compact(request.Context())';
    one(a,`if mode:=request.Header.Get("X-EF-Lab-Native-Cut");mode=="observe"||mode=="publish"{
  snapshot,err:=s.service.ResearchNativeCheckpoint(request.Context(),mode=="publish")
  if err!=nil{writeError(writer,http.StatusBadRequest,"checkpoint_failed",err);return}
  writeJSON(writer,http.StatusOK,snapshot)
  return
 }
 `+a);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('type daemonWave struct{','type daemonWave struct{\n Checkpoint struct{ Offer,Start,Done int64; Snapshot model.Snapshot; Published bool }');
    const o='work.Wait()\n if c,e:=wire(p.client,"/v1/invariants:fuzz-queue"';
    one(o,`work.Go(func(){
  z.Checkpoint.Offer=18250e6
  if delay:=time.Until(start.Add(time.Duration(z.Checkpoint.Offer)));delay>0{time.Sleep(delay)}
  z.Checkpoint.Start=time.Since(start).Nanoseconds()
  z.Checkpoint.Published=strings.Contains(policy,"checkpoint")
  mode:="observe";if z.Checkpoint.Published{mode="publish"}
  body,err:=json.Marshal(map[string]string{"protocol_version":model.ProtocolVersion})
  if err!=nil{t.Error(err);return}
  req,err:=http.NewRequest("POST","http://fixture/v1/maintenance:compact",bytes.NewReader(body))
  if err!=nil{t.Error(err);return}
  req.Header.Set("Content-Type","application/json")
  req.Header.Set("X-EF-Lab-Native-Cut",mode)
  resp,err:=p.client.Do(req)
  if err!=nil{t.Error(err);return}
  defer resp.Body.Close()
  if resp.StatusCode!=200{t.Errorf("checkpoint rejected: %d",resp.StatusCode);return}
  if err=json.NewDecoder(resp.Body).Decode(&z.Checkpoint.Snapshot);err!=nil{t.Error(err);return}
  z.Checkpoint.Done=time.Since(start).Nanoseconds()
 })
 `+o);
    one('order:=[]string{"fast-wake-light-pair","fast-wake-light-pair-boot","fast-wake-loaded-pair","fast-wake-loaded-pair-boot"}',
      'order:=[]string{"fast-wake-pair","fast-wake-pair-checkpoint","fast-wake-pair-boot","fast-wake-pair-checkpoint-boot"}');
  });
}
