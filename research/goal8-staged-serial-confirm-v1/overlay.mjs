import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,fn){
  let s=readFileSync(file,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)});
  writeFileSync(file,s);
}
const [mode,file,compact]=process.argv.slice(2);
if(mode==='prepare'){
  edit(file,one=>{
    const a='internal/journalgen/research_compact.go internal/journalgen/research_seal_trace.go`);';
    one(a,`internal/journalgen/research_compact.go internal/journalgen/research_seal_trace.go
cp "$confirm/restart.go.txt" "$st/research_serial_restart_test.go"
node "$confirm/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/research_compact.go`+'`);');
    one('|ResearchFrozenSync|ResearchFrozenSyncCuts)', '|ResearchFrozenSync|ResearchFrozenSyncCuts|ResearchSerialTimedRestart)');
  });
}else{
  assert.equal(mode,'apply');
  edit(file,one=>{
    one('if race{return []string{"group-fixed-backup","group-fixed-serial-backup","group-fixed-parallel-backup"}}',
      'if race{return []string{"group-fixed-backup","group-fixed-serial-backup","group-fixed"}}');
    one('return []string{"group-fixed-backup","group-high-small-parallel-backup","group-high-small-serial-backup","group-high-small-backup","group-fixed-serial-backup","group-fixed-parallel-backup"}',
      'return []string{"group-fixed","group-fixed-backup","group-fixed-serial-backup"}');
    one('func TestHandlerAuditTrace(t *testing.T) {',`func serialConfirmSeeds()[]int{
 if os.Getenv("EF_CAPTURE_SOAK_RACE")=="1"{return []int{414197}}
 return []int{3934265699,2552473779}
}

func TestHandlerAuditTrace(t *testing.T) {`);
    one('[]int{414197,786433}', 'serialConfirmSeeds()');
    one('if seed==786433{slices.Reverse(order)}','if seed==2552473779{slices.Reverse(order)}');
    one('if seed==786433{start=1}','if seed==2552473779{start=1}');
    one(`b.SealTrace=&journalgen.ResearchSealTrace{}
   sealCtx:=journalgen.WithResearchFrozenSync(journalgen.WithResearchSealTrace(budget,b.SealTrace),width)`,
      'sealCtx:=journalgen.WithResearchFrozenSync(budget,width)');
  });
  edit(compact,one=>{
    one('if trace!=nil{defer func(){trace.FrozenSync=meter.snapshot()}()}',`syncFrozen:=plan.file
 if trace!=nil{
  syncFrozen=func(path string)error{return meter.sync(path,plan.file)}
  defer func(){trace.FrozenSync=meter.snapshot()}()
 }`);
    one('e=meter.sync(target,plan.file)','e=syncFrozen(target)');
    one('e=researchSyncStaged(ctx,paths,plan.width,func(path string)error{return meter.sync(path,plan.file)})',
      'e=researchSyncStaged(ctx,paths,plan.width,syncFrozen)');
  });
}
