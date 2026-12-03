import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [handoff,control,store,handler]=process.argv.slice(2);
edit(handoff,one=>{
  one('Validation time.Duration','Validation time.Duration\n InitialHold time.Duration\n InitialSync time.Duration\n FinalHold time.Duration\n FinalSync time.Duration');
  one('func (j *Journal) RotateOffLock()(stats rotationStats,err error){',`
func (j *Journal) RotateOffLock()(rotationStats,error){return j.RotateAuthority(false)}
func (j *Journal) RotateAuthority(off bool)(stats rotationStats,err error){`);
  one('defer func(){stats.Fence+=time.Since(start);j.mu.Unlock()}()\n\t\tp=pendingPart',`
 defer func(){stats.InitialHold=time.Since(start);stats.Fence+=stats.InitialHold;j.mu.Unlock()}()
 p=pendingPart`);
  one('if e=publish(j.root,authority,next,true);e!=nil{return e}',
    'syncStart:=time.Now()\n e=publish(j.root,authority,next,true)\n stats.InitialSync=time.Since(syncStart)\n if e!=nil{return e}');
  one('err=func()error{\n\t\tj.mu.Lock()\n\t\tstart:=time.Now()\n\t\tdefer func(){stats.Fence+=time.Since(start);j.mu.Unlock()}()\n\t\tif j.cat.Pending',`
 if off{
  err=j.finalOutsideReceipt(p,part,&stats)
 }else{
 err=func()error{
  j.mu.Lock()
  start:=time.Now()
  defer func(){stats.FinalHold=time.Since(start);stats.Fence+=stats.FinalHold;j.mu.Unlock()}()
  if j.cat.Pending`);
  one('if e:=publish(j.root,authority,next,true);e!=nil{return e}\n\t\tj.cat=next',
    'syncStart:=time.Now()\n e:=publish(j.root,authority,next,true)\n stats.FinalSync=time.Since(syncStart)\n if e!=nil{return e}\n j.cat=next');
  one('}()\n\tif err==nil{j.checkpoint("offlock-published")}', '}()\n }\n if err==nil{j.checkpoint("offlock-published")}');
});
edit(control,one=>one('_,err:=j.RotateOffLock();must(t,err)\n\tt.Fatal("child missed cut")',
  '_,err:=j.RotateAuthority(target=="final-before-disk"||target=="final-after-disk");must(t,err)\n t.Fatal("child missed cut")'));
edit(store,one=>one('func (s *Store) ResearchRotateGeneration()error{',`
type ResearchRotationPhases struct {
 InitialHoldNS int64 \`json:"initial_hold_ns"\`
 InitialSyncNS int64 \`json:"initial_sync_ns"\`
 ValidationNS int64 \`json:"validation_ns"\`
 FinalHoldNS int64 \`json:"final_hold_ns"\`
 FinalSyncNS int64 \`json:"final_sync_ns"\`
}
func (s *Store) ResearchRotateAuthority(off bool)(ResearchRotationPhases,error){
 if s.gen==nil{return ResearchRotationPhases{},errors.New("generation backend required")}
 a,e:=s.gen.RotateAuthority(off)
 return ResearchRotationPhases{a.InitialHold.Nanoseconds(),a.InitialSync.Nanoseconds(),
  a.Validation.Nanoseconds(),a.FinalHold.Nanoseconds(),a.FinalSync.Nanoseconds()},e
}
func (s *Store) ResearchRotateGeneration()error{`));
edit(handler,one=>{
  one('"none","timer","gen-proof","gen-fair","gen-fair-50"','"none","timer","gen-proof","gen-final"');
  one('backupMode=="gen-proof"||backupMode=="gen-fair"||backupMode=="gen-fair-50"','backupMode=="gen-proof"||backupMode=="gen-final"');
  one('var rotations []int64','var rotations []int64\n var authorityPhases []libravdbstore.ResearchRotationPhases');
  one('if err:=f.db.ResearchRotateGeneration();err!=nil{rotateErr=err;return}',
      'ph,err:=f.db.ResearchRotateAuthority(backupMode=="gen-final")\n if err!=nil{rotateErr=err;return}\n authorityPhases=append(authorityPhases,ph)');
  one('filepath.Base(b.bundle),backupMode!="gen-proof",admit','filepath.Base(b.bundle),false,admit');
  one('"rotations":rotations,','"rotations":rotations,"authority_phases":authorityPhases,');
  one('FAIR_PAIRED %s','FINAL_AUTHORITY %s');
});
