import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,fn){
  let s=readFileSync(path,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
const [journal,handler]=process.argv.slice(2);
edit(journal,one=>{
  one('allowPending bool)(bytesHashed int64,fence time.Duration,err error){',`
 allowPending bool)(int64,time.Duration,error){
 return j.archiveAdmitted(ctx,name,peer,release,before,allowPending,nil)
}
func (j *Journal) ArchiveWithStageAdmission(ctx context.Context,name string,peer func(*os.File)([]byte,error),
 release func(),before func()error,admit func(func()bool,func(),func())error)(int64,time.Duration,error){
 return j.archiveAdmitted(ctx,name,peer,release,before,true,admit)
}
func (j *Journal) archiveAdmitted(ctx context.Context,name string,peer func(*os.File)([]byte,error),
 release func(),before func()error,allowPending bool,admit func(func()bool,func(),func())error)(bytesHashed int64,fence time.Duration,err error){`);
  one('fence,err=func()(time.Duration,error){\n\t\tj.mu.Lock()',`
 fence,err=func()(time.Duration,error){
  if admit!=nil{if err:=admit(j.mu.TryLock,j.mu.Lock,j.mu.Unlock);err!=nil{return 0,err}}else{j.mu.Lock()}`);
});
edit(handler,one=>{
  one('"none","timer","gen-timer","gen-proof"','"none","timer","gen-proof","gen-try"');
  one('backupMode=="gen-proof"||backupMode=="gen-timer"','backupMode=="gen-proof"||backupMode=="gen-try"');
  one('type attempt struct {','type attempt struct {\n Fences libravdbstore.ResearchPairFence `json:"fences"`');
  one(`if backupMode=="gen-proof"{
      budget,cancel:=context.WithDeadline(ctx,at.Add(1400*time.Millisecond))
      _,held,err=f.db.ResearchGenerationPairAfterProof(budget,filepath.Base(b.bundle),admit)
      cancel()
     }else if generation{_,held,err=f.db.ResearchGenerationPair(ctx,filepath.Base(b.bundle),admit)
     }else{held,err=f.db.ResearchClonePairWait(ctx,b.bundle,admit)}`,`
     if generation{
      budget,cancel:=context.WithDeadline(ctx,at.Add(1400*time.Millisecond))
      admission,stop:=context.WithDeadline(budget,at.Add(25*time.Millisecond))
      b.Fences,err=f.db.ResearchGenerationPairFences(budget,admission,filepath.Base(b.bundle),backupMode=="gen-try",admit)
      held=time.Duration(b.Fences.OuterHoldNS)
      stop();cancel()
     }else{held,err=f.db.ResearchClonePairWait(ctx,b.bundle,admit)}`);
  one('case err==nil: b.Status="sealed"', 'case err==nil: b.Status="sealed"\n     case errors.Is(err,libravdbstore.ErrPairAdmission): b.Status="lock-deadline";b.Clean=true');
  one('if b.Status=="pending"{if _,err:=os.Lstat', 'if b.Status=="pending"||b.Status=="lock-deadline"{if _,err:=os.Lstat');
  one('PROOF_PAIRED %s','FENCE_PAIRED %s');
});
