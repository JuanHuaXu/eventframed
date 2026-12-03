import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(file,f){
  let s=readFileSync(file,'utf8');
  f((a,b)=>{
    assert.equal(s.split(a).length,2,file+': '+a);
    s=s.replace(a,()=>b);
  });
  writeFileSync(file,s);
}
const pkg='"github.com/JuanHuaXu/eventframed/internal/labboot"';
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const a=String.raw`node "$pairStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`mkdir -p internal/labboot\ncp "$bootStudy/boot.go.txt" internal/labboot/boot.go\nnode "$bootStudy/overlay.mjs" apply\n`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('cmd/eventframed/main.go',one=>{
    one('"context"','"context"\n '+pkg);
    one('func main() {','func main() {\n labboot.Mark("main")');
    for(const [stage,a] of [
      ['store_begin','eventStore, err := libravdbstore.Open(storeConfig)'],
      ['rank_begin','rankDeltaStore, err := rankdelta.Open(settings.RankDeltaSQLitePath, settings.RankDeltaCacheEntries)'],
      ['service_begin','runtime, err := service.New(eventStore, activeEmbedder, service.Config{'],
      ['service_end','defer runtime.Close()'],
      ['prime_begin','if os.Getenv("EF_LAB_GRAPH_PAIR")=="1"{'],
      ['listen_begin','listener, cleanup, err := listen(settings.Listen)'],
      ['listen_end','defer cleanup()'],
    ]) one(a,`labboot.Mark("${stage}")\n `+a);
    for(const [stage,a] of [
      ['store_end','eventStore, err := libravdbstore.Open(storeConfig)'],
      ['rank_end','rankDeltaStore, err := rankdelta.Open(settings.RankDeltaSQLitePath, settings.RankDeltaCacheEntries)'],
    ])one(a,a+`\n labboot.Mark("${stage}")`);
  });
  const store='internal/store/libravdbstore/store.go';
  edit(store,one=>{
    one('"context"','"context"\n '+pkg);
    one('db, err := libra.Open(','labboot.Mark("native_begin")\n db, err := libra.Open(');
    one('s := &Store{','labboot.Mark("native_end")\n s := &Store{');
  });
  const g='internal/store/libravdbstore/research_generation_darwin.go';
  edit(g,one=>{
    one('"context"','"context"\n '+pkg);
    const a='func (s *Store) openGeneration(ctx context.Context,create bool)error{';
    one(a,a+'\n labboot.Mark("generation_begin")\n defer labboot.Mark("generation_end")');
  });
  edit('internal/api/server.go',one=>{
    one('"encoding/json"','"encoding/json"\n '+pkg);
    const a='func (s *Server) captureTurn(writer http.ResponseWriter, request *http.Request) {';
    one(a,a+'\n labboot.Mark("capture_enter")');
    const call='response, err := s.service.CaptureTurn(request.Context(), input)';
    one(call,call+'\n if err==nil{labboot.Mark("capture_durable");labboot.Emit()}');
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if reopen{cmd.Env=append', 'if reopen&&!verify&&strings.HasSuffix(policy,"-boot"){cmd.Env=append(cmd.Env,"EF_LAB_BOOT_TRACE=1")}\n if reopen{cmd.Env=append');
    one('type daemonWave struct{','type daemonWave struct{\n BootStages map[string]int64\n SpawnNS int64');
    one('if strings.Contains(policy,"fast"){z.CadenceMS=50}',`if strings.Contains(policy,"fast"){z.CadenceMS=50}
 if strings.Contains(policy,"light"){z.Offers=nil}`);
    one('q:=startDaemon(t,root,policy,true)','q:=startDaemon(t,root,policy,true)\n z.SpawnNS=time.Since(restart).Nanoseconds()');
    one('q.kill(t)\n verify:=labCommand',`q.kill(t)
 log,readErr:=os.ReadFile(filepath.Join(root,"restart.log"))
 if readErr!=nil{t.Fatal(readErr)}
 for _,line:=range strings.Split(string(log),"\\n"){
  if strings.HasPrefix(line,"BOOT_STAGES "){
   if z.BootStages!=nil{t.Fatal("duplicate boot trace")}
   if e:=json.Unmarshal([]byte(strings.TrimPrefix(line,"BOOT_STAGES ")),&z.BootStages);e!=nil{t.Fatal(e)}
  }
 }
 if strings.HasSuffix(policy,"-boot")!=(z.BootStages!=nil){t.Fatal("unexpected boot trace presence")}
 verify:=labCommand`);
    one('order:=[]string{"fast-off","fast-off-pair","fast-wake","fast-wake-pair"}',
      'order:=[]string{"fast-wake-light-pair","fast-wake-light-pair-boot","fast-wake-loaded-pair","fast-wake-loaded-pair-boot"}');
  });
}
