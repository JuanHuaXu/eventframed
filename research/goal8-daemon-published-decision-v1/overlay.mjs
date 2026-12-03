import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_DECISION_STUDY;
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
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  copyFileSync(join(here,'decision.go.txt'),st+'research_decision_publication.go');
  edit(st+'research_cut_receipt.go',one=>{
    one('if !cutReceiptEnabled||futureOnly{return func(){}}','if !futureOnly{s.researchRevokeDecision()}\n if !cutReceiptEnabled||futureOnly{return func(){}}');
  });
  edit(st+'store.go',one=>{
    one('type Store struct {','type Store struct {\n decisionPublication decisionPublication');
    one('s.researchAdvanceCutReceipt()','s.researchAdvanceCutReceipt()\n s.researchAdvanceDecision()');
    one('if cutReceiptEnabled{s.cutReceipt.markUnverified()}\n\t\t// Resolve','s.researchLoseDecisionAuthority()\n\t\t// Resolve');
    one('\tif err != nil {\n s.researchLoseDecisionAuthority()','if err==nil&&decisionPublishEnabled&&ctx.Value(researchLostCaptureKey{})==true{err=errResearchLostCaptureAck}\n\tif err != nil {\n s.researchLoseDecisionAuthority()');
  });
  edit(st+'research_capture_group.go',one=>{
    one('s.researchAdvanceCutReceipt()','s.researchAdvanceCutReceipt()\n s.researchAdvanceDecision()');
    one('if cutReceiptEnabled&&uncertain!=nil{s.cutReceipt.markUnverified()}','if uncertain!=nil{s.researchLoseDecisionAuthority()}');
  });
  edit(st+'research_fixed_read.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"','"github.com/JuanHuaXu/eventframed/internal/model"\n "github.com/JuanHuaXu/eventframed/internal/store"');
    one('f.view=v\n s.researchArmCutReceipt(tenant,cut)\n f.builds.Add(1)',`if !s.researchPrimeDecisionLocked(ctx,tenant,v){root.Close();return nil}
 f.view=v
 s.researchArmCutReceipt(tenant,cut)
 s.researchPublishDecisionLocked()
 f.builds.Add(1)`);
    const read='if err:=ctx.Err();err!=nil{return nil,graph,snap,true,err}';
    one(read,read+`
 publishedScope:=decisionPublishEnabled&&tenant==cutReceiptTenant&&cut.Equal(cutReceiptTime)
 if publishedScope&&s.decisionPublication.unverified.Load(){return nil,graph,snap,true,store.ErrStaleSnapshot}`);
    one('if v==nil{return fallback()}','if v==nil{if publishedScope&&s.decisionPublication.unverified.Load(){return nil,graph,snap,true,store.ErrStaleSnapshot};return fallback()}');
    const marker='// The lease protects memory, not logical validity.';
    one(marker,`if publishedScope{
  if g:=s.researchLoadDecision(v,tenant);g!=nil{
   s.decisionPublication.binds.Add(1)
   s.researchGraphState.hits.Add(1)
   f.hits.Add(1)
   return result,researchCloneDaemonGraph(g.graph),g.snapshot,true,nil
  }
  if s.decisionPublication.unverified.Load(){return nil,graph,snap,true,store.ErrStaleSnapshot}
  s.decisionPublication.fallback.Add(1)
 }
 `+marker);
  });
  edit(st+'research_daemon_delta_oracle.go',one=>{
    one('CutReceipt cutReceiptReport','CutReceipt cutReceiptReport\n DecisionPublication decisionReport');
    one('proof.CutReceipt=s.cutReceipt.report()','proof.CutReceipt=s.cutReceipt.report()\n proof.DecisionPublication=s.decisionPublication.report()');
  });
  edit(st+'research_daemon_contract.go',one=>one('if cutReceiptEnabled{return errors.New("cut receipt lab does not qualify paired archive publication")}',
    'if cutReceiptEnabled||decisionPublishEnabled{return errors.New("publication study does not qualify paired archive publication")}'));
  if(process.env.EF_DECISION_HARDENED==='1'){
    edit(st+'store.go',one=>{
      one('if err==nil&&decisionPublishEnabled&&ctx.Value(researchLostCaptureKey{})==true{err=errResearchLostCaptureAck}',
        'if hook,ok:=ctx.Value(researchLostCaptureKey{}).(func());ok&&err==nil&&decisionPublishEnabled{hook();err=errResearchLostCaptureAck}');
      one('if !cutAuthorized{s.writeMu.RLock();defer s.writeMu.RUnlock()}',`if !cutAuthorized{s.writeMu.RLock();defer s.writeMu.RUnlock()}
 if decisionPublishEnabled&&entry.TenantID==cutReceiptTenant&&entry.AsOf.Equal(cutReceiptTime)&&s.decisionPublication.unverified.Load(){return store.ErrStaleSnapshot}`);
    });
    edit(st+'research_fixed_read.go',one=>one('s.writeMu.RLock()\n f.mu.Lock();valid:=',
      's.writeMu.RLock()\n if publishedScope&&s.decisionPublication.unverified.Load(){s.writeMu.RUnlock();return nil,graph,snap,true,store.ErrStaleSnapshot}\n f.mu.Lock();valid:='));
  }
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{39140359,83374757}','[]int{102317099,38066219}');
    const before='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-cut-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-cut-boot"}';
    const clock=process.env.EF_DECISION_CLOCK;
    assert.ok(clock==='aligned'||clock==='shifted');
    const phase=clock==='aligned'?'phase00':'phase11';
    const arms=['','-cut','-pub','-cut-pub'].map(x=>JSON.stringify(`fast-wake-pair-flat-large-asof-${phase}-checkpoint-reserve-fixed${x}-boot`));
    one(before,`order:=[]string{${arms.join(',')}}`);
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"-pub-"){cmd.Env=append(cmd.Env,"EF_LAB_PUBLISHED_DECISION=1")}\n if reopen{cmd.Env=append');
  });
  if(process.env.EF_DECISION_CONTROL_LOG){
    const cache=process.env.EF_DECISION_CONTROL_CACHE;
    assert.ok(cache?.startsWith('/tmp/ef-published-decision.'),'expected disposable Go cache');
    const env={...process.env,GOCACHE:cache,GOPROXY:'off',GOSUMDB:'off',GOTOOLCHAIN:'local',GOTELEMETRY:'off',GOWORK:'off',GOMAXPROCS:'4'};
    const run=(exe,args)=>spawnSync(exe,args,{encoding:'utf8',env});
    const replace=run('go',['mod','edit','-replace=github.com/xDarkicex/libravdb=./libra','-replace=modernc.org/sqlite=./sqlite','-replace=modernc.org/libc=./libc']);
    assert.equal(replace.status,0,replace.stderr);
    copyFileSync(join(process.env.pairStudy,'pair.go.txt'),st+'research_daemon_graph_pair.go');
    copyFileSync(join(here,'decision_test.go.txt'),st+'research_published_decision_test.go');
    const fmt=run('gofmt',['-w','internal/journalgen','internal/store/libravdbstore']);
    assert.equal(fmt.status,0,fmt.stderr);
    const result=run('go',['test','-mod=readonly','-race','-count=1','-v','-run','^TestResearchPublishedDecision$','./internal/store/libravdbstore']);
    writeFileSync(process.env.EF_DECISION_CONTROL_LOG,(result.stdout??'')+(result.stderr??''));
    if(result.error)throw result.error;
    process.exit(result.status===0?73:1);
  }
}
