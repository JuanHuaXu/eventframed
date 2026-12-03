import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,f){
  let s=readFileSync(file,'utf8');
  f((a,b)=>{assert.equal(s.split(a).length,2,file+': '+a);s=s.replace(a,()=>b);});
  writeFileSync(file,s);
}
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const a=String.raw`node "$deltaStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`node "$heavyStudy/overlay.mjs" apply\n`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('cmd/eventframed/main.go',one=>one('ResearchPrimeDaemonGraphPair(context.Background(),"history")',
    'ResearchPrimeDaemonGraphPair(context.Background(),"captures")'));
  edit('internal/store/libravdbstore/research_daemon_delta_oracle.go',one=>{
    one('"sort"','"sort"\n "strconv"');
    one('const n=960','prefill,err:=strconv.Atoi(os.Getenv("EF_LAB_HEAVY_PREFILL"))\n if err!=nil||prefill!=320&&prefill!=960{return nil,fmt.Errorf("invalid heavy prefill")}\n n:=960+prefill');
    one('historical:=cut.Add(150*time.Second)','historical:=cut.Add(time.Minute)');
    one('for i:=range ids{ids[i]=fmt.Sprintf("capture-%03d",i)}',
      'for i:=range ids{if i<prefill{ids[i]=fmt.Sprintf("prefill-%04d",i)}else{ids[i]=fmt.Sprintf("capture-%03d",i-prefill)}}');
    // Exercise retirement and backfill on the same bound corpus, after all timed work.
    one('func researchCosine(', `func (s *Store) ResearchHeavyNegative(ctx context.Context)(any,error){
 const tenant="captures"
 at:=time.Unix(1700000000,0).UTC().Add(time.Minute)
 rows,err:=s.GetEventsWithVectors(ctx,tenant,[]string{"prefill-0001"},at)
 if err!=nil||len(rows)!=1{return nil,fmt.Errorf("load backfill template: %v",err)}
 e:=rows[0]
 e.ID="postflight-backfill"
 e.AvailableAt=at
 if r,err:=s.Put(ctx,e,e.Embedding,e.ID);err!=nil||r.Duplicate{return nil,fmt.Errorf("backfill put: %v",err)}
 if _,err:=s.GetEventsWithVectors(ctx,tenant,[]string{e.ID},at.Add(-time.Nanosecond));err==nil{
  return nil,fmt.Errorf("backfill leaked to earlier cutoff")
 }else if !errors.Is(err,store.ErrEventNotFound){return nil,err}
 if seen,err:=s.GetEventsWithVectors(ctx,tenant,[]string{e.ID},at);err!=nil||len(seen)!=1{
  return nil,fmt.Errorf("backfill not visible at cutoff: %v",err)
 }
 if d,err:=s.Delete(ctx,tenant,e.ID);err!=nil||!d.Deleted{return nil,fmt.Errorf("retire backfill: %v",err)}
 if _,err:=s.GetEventsWithVectors(ctx,tenant,[]string{e.ID},at);!errors.Is(err,store.ErrEventNotFound){
  return nil,fmt.Errorf("retired result survived: %v",err)
 }
 return map[string]bool{"backfill":true,"retired":true},nil
}

func researchCosine(`);
    one('"encoding/binary"','"encoding/binary"\n "errors"\n "github.com/JuanHuaXu/eventframed/internal/store"');
  });
  edit('internal/service/service.go',one=>{
    const a='func (s *Service) ResearchDeltaOracle(';
    one(a,`func (s *Service) ResearchHeavyNegative(ctx context.Context)(any,error){
 source,ok:=s.store.(interface{ResearchHeavyNegative(context.Context)(any,error)})
 if !ok{return nil,errors.New("heavy negative control unavailable")}
 return source.ResearchHeavyNegative(ctx)
}

`+a);
  });
  edit('internal/api/server.go',one=>{
    const a='if request.Header.Get("X-EF-Lab-Delta-Oracle")=="1"{';
    one(a,`if request.Header.Get("X-EF-Lab-Delta-Oracle")=="negative"{
  proof,err:=s.service.ResearchHeavyNegative(request.Context())
  if err!=nil{writeError(writer,http.StatusBadRequest,"negative_control_failed",err);return}
  writeJSON(writer,http.StatusOK,proof)
  return
 }
 `+a);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('"strings"','"strings"\n "strconv"');
    one('type daemonWave struct{','type daemonWave struct{\n Prefill int; HeavyNegative json.RawMessage');
    one('if reopen{cmd.Env=append','cmd.Env=append(cmd.Env,"EF_LAB_HEAVY_PREFILL="+strconv.Itoa(heavyPrefill(policy)))\n if reopen{cmd.Env=append');
    one('Timeout:3*time.Second','Timeout:12*time.Second');
    one('z.NativeBefore=deltaFixtureOracle(t,p)','z.NativeBefore=deltaFixtureOracle(t,p,"1")');
    one('z.NativeAfter=deltaFixtureOracle(t,q)','z.NativeAfter=deltaFixtureOracle(t,q,"1")');
    one('q.kill(t)\n log,readErr', 'z.HeavyNegative=deltaFixtureOracle(t,q,"negative")\n q.kill(t)\n log,readErr');
    one('func deltaFixtureOracle(t *testing.T,p *daemonProcess)json.RawMessage{','func deltaFixtureOracle(t *testing.T,p *daemonProcess,mode string)json.RawMessage{');
    one('req.Header.Set("X-EF-Lab-Delta-Oracle","1")','req.Header.Set("X-EF-Lab-Delta-Oracle",mode)');
    const pre='z:=daemonWave{Seed:seed,Policy:policy,Offers:makeOffers(seed,"off"),CadenceMS:30000,Profile:strings.Contains(policy,"trace")}';
    one(pre,`size:=heavyPrefill(policy)
 for base:=0;base<size;base+=8{
  var group sync.WaitGroup
  for i:=base;i<min(base+8,size);i++{
   group.Go(func(){captureOK(t,p,deltaPrefillCapture(i),false)})
  }
  group.Wait()
 }
 `+pre+'\n z.Prefill=size');
    one('o.Code,e=wireRecall(p.client,recallPayload(o.ID),&r,profile,o)',
      'input:=heavyRecallPayload(o.ID,o.Op)\n  o.Code,e=wireRecall(p.client,input,&r,profile,o)');
    one('if !safeRecall(r){e=fmt.Errorf("invalid historical packet")}else{o.Journal=r.BayesianShadow.JournalID}',
      'if !safeHeavyRecall(r,input){e=fmt.Errorf("invalid heavy packet")}else{o.Journal=r.BayesianShadow.JournalID}');
    const a='func deltaFixtureCapture(id string)model.CaptureTurnRequest{';
    one(a,`func heavyPrefill(policy string)int{if strings.Contains(policy,"large"){return 960};return 320}
func deltaPrefillCapture(n int)model.CaptureTurnRequest{
 req:=deltaFixtureCapture(fmt.Sprintf("capture-%03d",960+n))
 req.IdempotencyKey=fmt.Sprintf("prefill-%04d",n)
 req.Turn.ID=req.IdempotencyKey
 req.Turn.AvailableAt=corpusTime
 if n%4==0{req.Turn.AvailableAt=corpusTime.Add(80*time.Second)}
 req.Turn.OccurredAt=req.Turn.AvailableAt.Add(-2*time.Second)
 req.Turn.ObservedAt=req.Turn.AvailableAt.Add(-time.Second)
 return req
}
func heavyRecallPayload(id,op string)model.RecallRequest{
 var n int
 _,_ =fmt.Sscanf(id,op+"-%d",&n)
 cues:=[]string{"find the archive marker","which rack holds the lichen beacon","locate the granite signal",
  "retrieve the cobalt check","where was the compass transmitter","look up the cedar indicator",
  "which berth held the harbor beacon","identify last calibration landmark"}
 input:=recallPayload(id)
 input.TenantID="captures"
 input.SessionID=id
 input.Query=cues[n%len(cues)]
 if op=="recall"{input.AsOf=corpusTime.Add(3*time.Minute)}
 return input
}
func safeHeavyRecall(p model.ContextPacket,r model.RecallRequest)bool{
 if len(p.Candidates)==0||!p.BayesianShadow.JournalDurable||p.BayesianShadow.JournalID==""{return false}
 for _,c:=range p.Candidates{if c.Event.TenantID!=r.TenantID||c.Event.AvailableAt.After(r.AsOf){return false}}
 return true
}
`+a);
    one('order:=[]string{"fast-wake-pair-boot","fast-wake-pair-flat-boot","fast-wake-pair-checkpoint-boot","fast-wake-pair-flat-checkpoint-boot"}',
      'order:=[]string{"fast-wake-pair-boot","fast-wake-pair-flat-boot","fast-wake-pair-large-boot","fast-wake-pair-flat-large-boot"}');
  });
}
