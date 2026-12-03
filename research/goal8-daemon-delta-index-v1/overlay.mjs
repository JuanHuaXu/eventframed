import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,f){
  let s=readFileSync(file,'utf8');
  f((a,b)=>{assert.equal(s.split(a).length,2,file+': '+a);s=s.replace(a,()=>b);});
  writeFileSync(file,s);
}
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const a=String.raw`node "$groupStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`cp "$deltaStudy/oracle.go.txt" "$st/research_daemon_delta_oracle.go"\nnode "$deltaStudy/overlay.mjs" apply\n`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('internal/store/libravdbstore/store.go',one=>{
    const a='switch s.config.Quantization {';
    one(a,'if tenantID=="captures"&&researchFlatCaptures{options[1]=libra.WithFlat()}\n '+a);
  });
  edit('internal/service/service.go',one=>{
    const a='func (s *Service) ResearchNativeCheckpoint(';
    one(a,`func (s *Service) ResearchDeltaOracle(ctx context.Context)(any,error){
 source,ok:=s.store.(interface{ResearchDeltaOracle(context.Context)(any,error)})
 if !ok{return nil,errors.New("delta oracle unavailable")}
 return source.ResearchDeltaOracle(ctx)
}

`+a);
  });
  edit('internal/api/server.go',one=>{
    const a='response, err := s.service.Compact(request.Context())';
    one(a,`if request.Header.Get("X-EF-Lab-Delta-Oracle")=="1"{
  proof,err:=s.service.ResearchDeltaOracle(request.Context())
  if err!=nil{writeError(writer,http.StatusBadRequest,"oracle_failed",err);return}
  writeJSON(writer,http.StatusOK,proof)
  return
 }
 `+a);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"flat"){cmd.Env=append(cmd.Env,"EF_LAB_FLAT_CAPTURES=1")}\n if reopen{cmd.Env=append');
    one('type daemonWave struct{','type daemonWave struct{\n NativeBefore,NativeAfter json.RawMessage');
    const capture='turn(o.ID,"captures",0,corpusTime.Add(2*time.Minute))';
    // The same Capture bytes must be used in the serving and replay paths.
    one(capture+',&r)', 'deltaFixtureCapture(o.ID),&r)');
    one(capture+',true)', 'deltaFixtureCapture(o.ID),true)');
    one('turn("after-backups","captures",0,corpusTime.Add(2*time.Minute))','turn("after-backups","captures",0,corpusTime.Add(4*time.Minute))');
    one('turn("fresh-after-reap","captures",0,corpusTime.Add(2*time.Minute))','turn("fresh-after-reap","captures",0,corpusTime.Add(4*time.Minute))');
    one('p.kill(t)\n restart:=time.Now()', 'z.NativeBefore=deltaFixtureOracle(t,p)\n p.kill(t)\n restart:=time.Now()');
    one('z.FreshNS=time.Since(restart).Nanoseconds()', 'z.FreshNS=time.Since(restart).Nanoseconds()\n z.NativeAfter=deltaFixtureOracle(t,q)');
    const a='func TestResearchDaemonContract(t *testing.T){';
    one(a,`func deltaFixtureCapture(id string)model.CaptureTurnRequest{
 var n int
 if _,err:=fmt.Sscanf(id,"capture-%d",&n);err!=nil{panic(err)}
 available:=corpusTime.Add(2*time.Minute)
 if n%4==0{available=corpusTime.Add(3*time.Minute)}
 req:=turn(id,"captures",n,available)
 words:=[]string{"birch","lichen","harbor","granite","cobalt","archive","compass","willow","cinder","basalt","quartz","dune","cedar","marble","delta","glacier"}
 req.Turn.UserText="Where is the "+words[n%len(words)]+" "+words[n/len(words)%len(words)]+" beacon?"
 req.Turn.AssistantText=fmt.Sprintf("The %s %s beacon is at rack %d because of scheduled calibration.",words[n%len(words)],words[n/len(words)%len(words)],n)
 return req
}
func deltaFixtureOracle(t *testing.T,p *daemonProcess)json.RawMessage{
 t.Helper()
 body,err:=json.Marshal(map[string]string{"protocol_version":model.ProtocolVersion})
 if err!=nil{t.Fatal(err)}
 req,err:=http.NewRequest("POST","http://fixture/v1/maintenance:compact",bytes.NewReader(body))
 if err!=nil{t.Fatal(err)}
 req.Header.Set("Content-Type","application/json")
 req.Header.Set("X-EF-Lab-Delta-Oracle","1")
 resp,err:=p.client.Do(req)
 if err!=nil{t.Fatal(err)}
 defer resp.Body.Close()
 raw,err:=io.ReadAll(resp.Body)
 if err!=nil||resp.StatusCode!=200{t.Fatalf("delta oracle status %d: %v %.300s",resp.StatusCode,err,raw)}
 return raw
}
`+a);
    one('order:=[]string{"fast-wake-pair","fast-wake-pair-checkpoint","fast-wake-pair-boot","fast-wake-pair-checkpoint-boot"}',
      'order:=[]string{"fast-wake-pair-boot","fast-wake-pair-flat-boot","fast-wake-pair-checkpoint-boot","fast-wake-pair-flat-checkpoint-boot"}');
  });
}
