import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_PREWARM_STUDY;
const st='internal/store/libravdbstore/';
function edit(file,patch){
  let s=readFileSync(file,'utf8');
  patch((a,b)=>{assert.equal(s.split(a).length,2,`${file}: ${a}`);s=s.replace(a,()=>b);});
  writeFileSync(file,s);
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2],file=join(base,'overlay.mjs');
  writeFileSync(file,readFileSync(file,'utf8')+`
if(process.argv[2]==='apply')await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
`);
  edit(join(base,'run.sh'),one=>one(`for clock in aligned shifted; do
  export EF_DECISION_CLOCK="$clock"
  mkdir "$out/$clock"
  sh "$scratch/$base/run.sh" "$out/$clock" "$repo"
  node "$study/score.mjs" "$clock" "$out/$clock" > "$out/$clock/summary.json"
done
node "$study/matrix.mjs" "$out" > "$out/matrix.json"`,
    'sh "$scratch/$base/run.sh" "$out" "$repo"'));
}else{
  copyFileSync(join(here,'prewarm.go.txt'),st+'research_scheduled_prewarm.go');
  copyFileSync(join(here,'prewarm_client.go.txt'),'cmd/eventframed/research_prewarm_test.go');
  edit(st+'store.go',one=>one('type Store struct {','type Store struct {\n researchPrewarm researchPrewarmState'));
  edit(st+'research_fixed_read.go',one=>one('f.view=v\n s.researchArmCutReceipt(tenant,cut)',
    'if ctx.Err()!=nil{root.Close();return nil}\n f.view=v\n s.researchArmCutReceipt(tenant,cut)'));
  edit('internal/service/service.go',one=>{
    const marker='func (s *Service) ResearchDeltaOracle(';
    one(marker,`func(s *Service) ResearchScheduledPrewarm(ctx context.Context,tenant string,cut,expires time.Time)(any,error){
 source,ok:=s.store.(interface{ResearchScheduledPrewarm(context.Context,string,time.Time,time.Time)(any,error)})
 if !ok{return nil,errors.New("prewarm unavailable")}
 return source.ResearchScheduledPrewarm(ctx,tenant,cut,expires)
}

`+marker);
  });
  edit('internal/api/server.go',one=>{
    const begin='func (s *Server) compact(writer http.ResponseWriter, request *http.Request) {';
    one(begin,begin+`
 if request.Header.Get("X-EF-Lab-Prewarm")=="1"{
  var plan struct{Tenant string;Cut,Expires time.Time}
  if err:=json.NewDecoder(http.MaxBytesReader(writer,request.Body,1024)).Decode(&plan);err!=nil{
   writeError(writer,http.StatusBadRequest,"invalid_lab_plan",err);return
  }
  proof,err:=s.service.ResearchScheduledPrewarm(request.Context(),plan.Tenant,plan.Cut,plan.Expires)
  if err!=nil{writeError(writer,http.StatusBadRequest,"prewarm_rejected",err);return}
  writeJSON(writer,http.StatusOK,proof)
  return
 }`);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{102317099,38066219}','[]int{145010683,52719428}');
    const initial='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-cut-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-pub-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-cut-pub-boot"}';
    const arms=['phase00','phase11'].flatMap(phase=>['','-warm'].map(x=>JSON.stringify(`fast-wake-pair-flat-large-asof-${phase}-checkpoint-reserve-fixed-cut-pub${x}-boot`)));
    one(initial,`order:=[]string{${arms.join(',')}}`);
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"-warm-"){cmd.Env=append(cmd.Env,"EF_LAB_SCHEDULED_PREWARM=1")}\n if reopen{cmd.Env=append');
    one('type daemonWave struct{','type daemonWave struct{\n Plan chargedPlan');
    one('start:=time.Now().Add(150*time.Millisecond)\n var work sync.WaitGroup','start:=time.Now().Add(150*time.Millisecond)\n var work sync.WaitGroup\n work.Go(func(){z.Plan=offerHistoricalPlan(p.client,start)})');
  });
  if(process.env.EF_PREWARM_CONTROL_LOG){
    const cache=process.env.EF_PREWARM_CONTROL_CACHE;
    assert.ok(cache?.startsWith('/tmp/ef-charged-prewarm.'),'expected disposable Go cache');
    const env={...process.env,GOCACHE:cache,GOPROXY:'off',GOSUMDB:'off',GOTOOLCHAIN:'local',GOTELEMETRY:'off',GOWORK:'off',GOMAXPROCS:'4'};
    const run=(exe,args)=>spawnSync(exe,args,{encoding:'utf8',env});
    const replace=run('go',['mod','edit','-replace=github.com/xDarkicex/libravdb=./libra','-replace=modernc.org/sqlite=./sqlite','-replace=modernc.org/libc=./libc']);
    assert.equal(replace.status,0,replace.stderr);
    copyFileSync(join(process.env.pairStudy,'pair.go.txt'),st+'research_daemon_graph_pair.go');
    copyFileSync(join(here,'prewarm_test.go.txt'),st+'research_scheduled_prewarm_test.go');
    const fmt=run('gofmt',['-w','internal/journalgen','internal/store/libravdbstore']);
    assert.equal(fmt.status,0,fmt.stderr);
    const result=run('go',['test','-mod=readonly','-race','-count=1','-v','-run','^TestResearchChargedPrewarm$','./internal/store/libravdbstore']);
    writeFileSync(process.env.EF_PREWARM_CONTROL_LOG,(result.stdout??'')+(result.stderr??''));
    if(result.error)throw result.error;
    process.exit(result.status===0?73:1);
  }
}
