import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const st='internal/store/libravdbstore/';
function edit(file,apply){
  let source=readFileSync(file,'utf8');
  apply((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_FIXED_READ_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  copyFileSync(join(process.env.EF_FIXED_READ_STUDY,'fixed.go.txt'),st+'research_fixed_read.go');
  edit(st+'store.go',one=>{
    one('type Store struct {','type Store struct {\n fixedRead fixedReadState');
  });
  const path=st+'store.go';
  let source=readFileSync(path,'utf8');
  const before=source.indexOf('func (s *Store) Put('),after=source.indexOf('func (s *Store) PutComposition(');
  assert.ok(before>=0&&after>before);
  const publish='s.researchAdvanceCapturePair()';
  const part=source.slice(before,after);
  assert.equal(part.split(publish).length,2);
  source=source.slice(0,before)+part.replace(publish,'if fixedReadEnabled{s.fixedRead.inserted(event.TenantID,event.AvailableAt)}\n '+publish)+
    source.slice(after).replaceAll('s.researchGraphState.view.Store(nil)','s.researchGraphState.view.Store(nil)\n if fixedReadEnabled{s.fixedRead.clear()}');
  writeFileSync(path,source);
  edit(st+'research_capture_group.go',one=>{
    const a='recordIngestMotion(s.ingestMotion, version, job.at)';
    one(a,a+'\n if fixedReadEnabled{s.fixedRead.inserted(job.tenant,job.at)}');
    one('return uncertain','if fixedReadEnabled&&uncertain!=nil{s.fixedRead.clear()}\n return uncertain');
  });
  edit(st+'research_daemon_delta_oracle.go',one=>{
    one('"context"','"context"\n "encoding/json"');
    one('FlatAsOf flatAsOfReport','FlatAsOf flatAsOfReport\n FixedRead fixedReadReport\n FixedExact int');
    one('proof.FlatAsOf=s.flatAsOfStats.snapshot()','proof.FixedRead=s.fixedRead.report()\n if fixedReadEnabled{s.fixedRead.clear()}\n proof.FlatAsOf=s.flatAsOfStats.snapshot()');
    one('seen:=map[string]bool{}',`if fixedReadEnabled&&asOf==historical{
    native,serr:=json.Marshal(got)
    if serr!=nil{return nil,serr}
    for i:=0;i<2;i++{
     previous:=s.fixedRead.hits.Load()
     cached,_,_,used,err:=s.ResearchFixedRead(ctx,tenant,q,asOf,k)
     encoded,serr:=json.Marshal(cached)
     if err!=nil||serr!=nil||!used||string(encoded)!=string(native)||i==1&&s.fixedRead.hits.Load()!=previous+1{
      return nil,fmt.Errorf("fixed search parity failed at historical oracle %d pass %d: %v",j,i,err)
     }
    }
    proof.FixedExact++
   }
   seen:=map[string]bool{}`);
    const prepare='if flatAsOfEnabled{at=time.Unix(1699999999,1).UTC();e.AvailableAt=at}';
    one(prepare,prepare+`
 var emptyWitness,backfillWitness model.Snapshot
 if fixedReadEnabled{
  for i:=0;i<2;i++{
   count,_,snap,used,err:=s.ResearchFixedRead(ctx,tenant,e.Embedding,at,20)
   if err!=nil||!used||len(count)!=0{return nil,fmt.Errorf("fixed pre-backfill parity: %v",err)}
   emptyWitness=snap
  }
 }`);
    one('"encoding/json"','"encoding/json"\n "github.com/JuanHuaXu/eventframed/internal/model"');
    one('if d,err:=s.Delete(ctx,tenant,e.ID);',`if fixedReadEnabled{
  got,_,snap,used,err:=s.ResearchFixedRead(ctx,tenant,e.Embedding,at,20)
  if err!=nil||!used||len(got)!=1||got[0].Event.ID!=e.ID||snap.RuntimeVersion==emptyWitness.RuntimeVersion{
   return nil,fmt.Errorf("fixed backfill invalidation: %v",err)
  }
  backfillWitness=snap
 }
 if d,err:=s.Delete(ctx,tenant,e.ID);`);
    one('return map[string]bool{"backfill":true,"retired":true},nil',`if fixedReadEnabled{
  got,_,snap,used,err:=s.ResearchFixedRead(ctx,tenant,e.Embedding,at,20)
  if err!=nil||!used||len(got)!=0||snap.RuntimeVersion==backfillWitness.RuntimeVersion{
   return nil,fmt.Errorf("fixed retirement invalidation: %v",err)
  }
 }
 return map[string]bool{"backfill":true,"retired":true},nil`);
  });
  edit('internal/service/service.go',one=>{
    const a='results, nominationContract, err := s.nominateCandidates(ctx, request, queryText, vector, searchLimit)';
    one(a,`var results []store.SearchResult
 var nominationContract string
 var pinnedGraph model.PredictiveGraph
 var pinnedSnapshot model.Snapshot
 var usedFixed bool
 if candidate,ok:=s.store.(interface{ResearchFixedRead(context.Context,string,[]float32,time.Time,int)([]store.SearchResult,model.PredictiveGraph,model.Snapshot,bool,error)});ok&&s.retriever==nil{
  results,pinnedGraph,pinnedSnapshot,usedFixed,err=candidate.ResearchFixedRead(ctx,request.TenantID,vector,request.AsOf,searchLimit)
 }
 if !usedFixed{results,nominationContract,err=s.nominateCandidates(ctx,request,queryText,vector,searchLimit)
 }else{nominationContract="embedded-vector-search"}`);
    one('predictiveGraph,pairSnapshot,pairedGraph,graphErr:=s.researchRecallGraph(ctx,request.TenantID)',`predictiveGraph,pairSnapshot,pairedGraph:=pinnedGraph,pinnedSnapshot,usedFixed
 var graphErr error
 if !usedFixed{predictiveGraph,pairSnapshot,pairedGraph,graphErr=s.researchRecallGraph(ctx,request.TenantID)}`);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    const a='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-boot","fast-wake-pair-flat-large-asof-phase01-boot","fast-wake-pair-flat-large-asof-phase10-boot","fast-wake-pair-flat-large-asof-phase11-boot"}';
    one(a,'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot"}');
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"fixed"){cmd.Env=append(cmd.Env,"EF_LAB_FIXED_READ=1")}\n if reopen{cmd.Env=append');
    one('input.Query=cues[n%len(cues)]','input.Query=cues[n%len(cues)]\n if op=="audit"&&n%2==1{input.Query+=fmt.Sprintf(" survey offset %d",n)}');
  });
}
