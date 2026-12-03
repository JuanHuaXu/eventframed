import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

function edit(path,f) {
  let s=readFileSync(path,'utf8');
  f((old,next)=>{
    assert.equal(s.split(old).length,2,path+': '+old);
    s=s.replace(old,()=>next);
  });
  writeFileSync(path,s);
}
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const stage=String.raw`one(a,a+'\nnode "$offStudy/overlay.mjs" apply');`;
    one(stage,String.raw`one(a,a+'\nnode "$offStudy/overlay.mjs" apply\nnode "$pairStudy/overlay.mjs" apply\ncp "$wakeStudy/wake.go.txt" internal/service/research_audit_wake.go\ncp "$pairStudy/pair.go.txt" "$st/research_daemon_graph_pair.go"\ncp "$pairStudy/pair_test.go.txt" internal/service/research_daemon_graph_pair_test.go\ngofmt -w internal/journalgen "$st" internal/service/research_daemon_graph_pair_test.go\nexport GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4\ngo mod edit -replace=github.com/xDarkicex/libravdb=./libra -replace=modernc.org/sqlite=./sqlite -replace=modernc.org/libc=./libc\ngo test -mod=readonly -race -count=1 -v -run "^TestResearchDaemonGraphPair$" ./internal/service > "$out/graph-controls.txt"');`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('internal/store/libravdbstore/store.go',one=>{
    one('type Store struct {','type Store struct {\n researchGraphState researchGraphPairState');
  });
  const path='internal/store/libravdbstore/store.go';
  let source=readFileSync(path,'utf8');
  const capture=source.indexOf('func (s *Store) Put(');
  const boundary=source.indexOf('func (s *Store) PutComposition(');
  assert.ok(capture>=0&&boundary>capture);
  const write='s.snapshot = next';
  assert.equal(source.slice(capture,boundary).split(write).length,2);
  assert.ok(source.split(write).length>=15);
  source=source.slice(0,capture)+source.slice(capture,boundary).replace(write,'s.snapshot = next\n s.researchAdvanceCapturePair()')+
    source.slice(boundary).replaceAll(write,'s.snapshot = next\n s.researchGraphState.view.Store(nil)');
  writeFileSync(path,source);
  edit('internal/store/libravdbstore/research_capture_group.go',one=>{
    const committed='recordIngestMotion(s.ingestMotion, version, job.at)\n\t\t\t}';
    one(committed,committed+'\n s.researchAdvanceCapturePair()');
  });
  edit('cmd/eventframed/main.go',one=>{
    one('defer runtime.Close()',`defer runtime.Close()
 if os.Getenv("EF_LAB_GRAPH_PAIR")=="1"{
  if err:=eventStore.ResearchPrimeDaemonGraphPair(context.Background(),"history");err!=nil{return err}
 }`);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if reopen{cmd.Env=append', 'if strings.Contains(policy,"pair"){cmd.Env=append(cmd.Env,"EF_LAB_GRAPH_PAIR=1")}\n if reopen{cmd.Env=append');
    one('order:=[]string{"fast-off","fast-wake","fast-off-trace","fast-wake-trace"}',
      'order:=[]string{"fast-off","fast-off-pair","fast-wake","fast-wake-pair"}');
  });
  edit('internal/model/background_fuzz.go',one=>one('LabWakeStarts uint64','LabWakeStarts uint64\n LabGraphHits uint64'));
  edit('internal/service/background_fuzz.go',one=>{
    one('return s.backgroundFuzz.Status()',`status:=s.backgroundFuzz.Status()
 if witness,ok:=s.store.(interface{ResearchDaemonGraphHits() uint64});ok{
  status.LabGraphHits=witness.ResearchDaemonGraphHits()
 }
 return status`);
  });
  edit('internal/service/service.go',one=>{
    const graph='predictiveGraph, graphErr := s.store.GetPredictiveGraph(ctx, request.TenantID)';
    one(graph,`predictiveGraph,pairSnapshot,pairedGraph,graphErr:=s.researchRecallGraph(ctx,request.TenantID)`);
    one('snapStart:=probe.Now()\n snapshot := s.store.Snapshot(ctx)',`snapStart:=probe.Now()
 snapshot:=pairSnapshot
 if !pairedGraph{snapshot=s.store.Snapshot(ctx)}`);
  });
  // Copy a separate service helper into the existing generated service test path.
  const svc='internal/service/background_fuzz.go';
  edit(svc,one=>{
    const a='var researchAuditWorkerOff=';
    one(a,`var researchDaemonPair=os.Getenv("EF_LAB_GRAPH_PAIR")=="1"

func (s *Service) researchRecallGraph(ctx context.Context,tenant string)(model.PredictiveGraph,model.Snapshot,bool,error){
 if researchDaemonPair{
  if source,ok:=s.store.(interface{
   ResearchReadDaemonGraphPair(context.Context,string)(model.PredictiveGraph,model.Snapshot,bool,error)
  });ok{
   return source.ResearchReadDaemonGraphPair(ctx,tenant)
  }
 }
 g,err:=s.store.GetPredictiveGraph(ctx,tenant)
 return g,model.Snapshot{},false,err
}

`+a);
  });
}
