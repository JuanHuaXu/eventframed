import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file, patches) {
  let s=readFileSync(file,'utf8');
  for(const [old,value] of patches){
    assert.equal(s.split(old).length,2,old);
    s=s.replace(old,()=>value);
  }
  writeFileSync(file,s);
}
const [backup,child,handler]=process.argv.slice(2);
edit(backup, [['\n\tf, e := os.CreateTemp(out, ".manifest-")', `
 return sealResearchPair(out, manifest)
}
func sealResearchPair(out string, manifest pairedManifest) error {
 f, e := os.CreateTemp(out, ".manifest-")`]]);
edit(child, [['if e = s.ResearchBackupPair(context.Background(), out); e != nil {', `
 if os.Getenv("EF_PAIR_CLONE_CUT")=="1" {
  _,e=s.ResearchClonePair(context.Background(),out)
 }else{
  e=s.ResearchBackupPair(context.Background(),out)
 }
 if e != nil {`]]);
edit(handler, [
 ['"none","fenced","optimistic"', '"none","fenced","clone"'],
 ['  Snapshot uint64','  Held int64 `json:"hold_ns"`\n  Restore int64 `json:"restore_ns"`\n  Snapshot uint64'],
 ['if backupMode=="optimistic"{backupErr=f.db.ResearchBackupPairOptimistic(ctx,bundle)}',
  'if backupMode=="clone"{var held time.Duration; held,backupErr=f.db.ResearchClonePair(ctx,bundle); backup.Held=int64(held)}'],
 ['restored,e:=libravdbstore.ResearchRestorePair','restoreStart:=clock()\n restored,e:=libravdbstore.ResearchRestorePair'],
 ['defer restored.Close()', 'backup.Restore=clock()-restoreStart\n defer restored.Close()'],
 ['LOADED_PAIR %s','CLONED_PAIR %s'],
]);
