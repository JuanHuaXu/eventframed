import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [mode,file,aux]=process.argv.slice(2);
if(mode==='prepare'){
  edit(file,one=>{
    const line='node "$soak/overlay.mjs" apply internal/handleraudit/handler_test.go "$st/research_audit_probe.go" internal/journalgen/journal.go';
    one(line,`${line}
cp "$direct/direct.go.txt" internal/journalgen/research_direct.go
cp "$direct/direct_test.go.txt" internal/journalgen/research_direct_test.go
cp "$direct/restore.go.txt" "$st/research_direct_restore.go"
cp "$direct/restore_test.go.txt" "$st/research_direct_restore_test.go"
node "$direct/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go`);
    one('ResearchCaptureTimedRestart)$\');','ResearchDirectBudget|ResearchDirectPair|ResearchDirectProcessCuts)$\');');
  });
  edit(aux,one=>one("rg -c '^CAPTURE_SOAK ' \"$out/race.txt\")\" -eq 4",
    "rg -c '^DIRECT_RESTORE ' \"$out/race.txt\")\" -eq 3"));
  process.exit(0);
}
assert.equal(mode,'apply');
edit(aux,one=>{
  one('type Journal struct {','type Journal struct {\n directSeal bool');
  one('bytesHashed=m.Active.Bytes','if j.directSeal{if err=checkDirectSeal(ctx,j.root,name,m);err!=nil{return}}\n bytesHashed=m.Active.Bytes');
});
edit(file,one=>{
  one('"context"','"context"\n "runtime"');
  one('"single","group","single-backup","group-backup"','"group","group-map-backup","group-direct-backup"');
  one('origin := time.Now().Add(25 * time.Millisecond)',`
 if backupMode=="group-direct-backup"{f.db.ResearchEnableDirectSeal()}
 origin := time.Now().Add(25 * time.Millisecond)`);
  one('type attempt struct {','type attempt struct {\n RestoreAlloc uint64 `json:"restore_alloc,omitempty"`');
  one('case errors.Is(err,errStageTooLarge):','case errors.Is(err,errStageTooLarge)||errors.Is(err,journalgen.ErrDirectBudget):');
  one('if generation{restored,e=f.db.ResearchRestoreGenerationPair(filepath.Base(bundle),dest,f.cfg)\n }else{restored,e=libravdbstore.ResearchRestorePair(bundle,dest,f.cfg)}',
    `var priorAlloc,afterAlloc runtime.MemStats
 runtime.ReadMemStats(&priorAlloc)
 if backupMode=="group-direct-backup"{
  restored,e=f.db.ResearchRestoreDirect(ctx,filepath.Base(bundle),dest,f.cfg)
 }else if generation{
  restored,e=f.db.ResearchRestoreGenerationPair(filepath.Base(bundle),dest,f.cfg)
 }else{restored,e=libravdbstore.ResearchRestorePair(bundle,dest,f.cfg)}
 runtime.ReadMemStats(&afterAlloc)
 backup.RestoreAlloc=afterAlloc.TotalAlloc-priorAlloc.TotalAlloc`);
  one('CAPTURE_SOAK %s','DIRECT_RESTORE %s');
});
