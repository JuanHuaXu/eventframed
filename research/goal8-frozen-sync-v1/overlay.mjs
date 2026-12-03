import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,fn){
  let s=readFileSync(file,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)});
  writeFileSync(file,s);
}
const [mode,file,journal,compact,trace]=process.argv.slice(2);
if(mode==='prepare'){
  edit(file,one=>{
    const a='internal/journalgen/research_seal_trace.go\nnode "$profile/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go internal/journalgen/research_compact.go';
    one(a,`${a}
cp "$syncexp/sync.go.txt" internal/journalgen/research_frozen_sync.go
cp "$syncexp/controls.go.txt" internal/journalgen/research_frozen_sync_test.go
node "$syncexp/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go internal/journalgen/research_compact.go internal/journalgen/research_seal_trace.go`);
    const point='one(a, `internal/journalgen/research_merge_window.go';
    one(point,`one('|ResearchMergeWindow|ResearchMergeWindowCuts)', '|ResearchMergeWindow|ResearchMergeWindowCuts|ResearchFrozenSync|ResearchFrozenSyncCuts)');
    one("one(' -eq 4',' -eq 2');", "one(' -eq 4',' -eq 3');");
    ${point}`);
  });
}else{
  assert.equal(mode,'apply');
  edit(file,one=>{
    one('if race{return []string{"group-fixed-backup","group-fixed-traced-backup"}}',
      'if race{return []string{"group-fixed-backup","group-fixed-serial-backup","group-fixed-parallel-backup"}}');
    one('return []string{"group-fixed-backup","group-high-small-traced-backup","group-high-small-backup","group-fixed-traced-backup"}',
      'return []string{"group-fixed-backup","group-high-small-parallel-backup","group-high-small-serial-backup","group-high-small-backup","group-fixed-serial-backup","group-fixed-parallel-backup"}');
    one(`sealCtx:=budget
   if strings.Contains(backupMode,"-traced-"){
    b.SealTrace=&journalgen.ResearchSealTrace{}
    sealCtx=journalgen.WithResearchSealTrace(budget,b.SealTrace)
   }`,`width:=0
   if strings.Contains(backupMode,"-serial-"){width=1}
   if strings.Contains(backupMode,"-parallel-"){width=2}
   b.SealTrace=&journalgen.ResearchSealTrace{}
   sealCtx:=journalgen.WithResearchFrozenSync(journalgen.WithResearchSealTrace(budget,b.SealTrace),width)`);
  });
  edit(journal,one=>{
    one('type Journal struct {',`type Journal struct {
 researchFrozenOnce sync.Once
 researchFrozenSlot chan struct{}`);
    one('if err=cloneFrozen(ctx,j.root,bundle,m.Frozen);','if err=j.cloneFrozen(ctx,j.root,bundle,m.Frozen);');
  });
  edit(trace,one=>one('type ResearchSealTrace struct {',`type ResearchSealTrace struct {
 FrozenSync researchSyncStats`));
  edit(compact,one=>{
    one('func cloneFrozen(ctx context.Context,root,bundle string,parts []Part)error{',
      `func (j *Journal) cloneFrozen(ctx context.Context,root,bundle string,parts []Part)error{
 if err:=j.researchAcquireFrozen(ctx);err!=nil{return err}
 defer func(){<-j.researchFrozenSlot}()
 plan,_:=ctx.Value(researchFrozenSyncKey{}).(researchFrozenSyncPlan)
 if plan.width<0||plan.width>2{return errors.New("invalid frozen sync width")}
 if plan.file==nil{plan.file=syncFile}
 var meter researchSyncMeter`);
    one('trace:=researchSeal(ctx)\n dest,e:=os.Open(bundle)',`trace:=researchSeal(ctx)
 if trace!=nil{defer func(){trace.FrozenSync=meter.snapshot()}()}
 dest,e:=os.Open(bundle)`);
    one('defer dest.Close()\n for _,p:=range parts{',
      'defer dest.Close()\n var paths []string\n for _,p:=range parts{');
    one(`began=trace.clock()
  e=syncFile(filepath.Join(bundle,p.Name))
  trace.add(sealFrozenSync,began)
  if e!=nil{return e}
 }
 if e:=ctx.Err();e!=nil{return e}
 began:=trace.clock()`,`target:=filepath.Join(bundle,p.Name)
  if plan.width!=0{paths=append(paths,target);continue}
  began=trace.clock()
  e=meter.sync(target,plan.file)
  trace.add(sealFrozenSync,began)
  if e!=nil{return e}
 }
 if plan.width!=0{
  began:=trace.clock()
  e=researchSyncStaged(ctx,paths,plan.width,func(path string)error{return meter.sync(path,plan.file)})
  trace.add(sealFrozenSync,began)
  if e!=nil{return e}
 }
 if e:=ctx.Err();e!=nil{return e}
 if plan.beforeDir!=nil{if e=plan.beforeDir();e!=nil{return e}}
 began:=trace.clock()`);
  });
}
