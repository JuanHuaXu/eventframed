import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [journal,handoff,cut,store,facade,handler]=process.argv.slice(2);
edit(journal,one=>{
  one('activeWitness witness','activeWitness witness\n writePaused chan struct{}');
  one('if _,err:=j.db.Exec("INSERT INTO receipts VALUES (?,?)",id,payload);err!=nil{return err}',
      'if j.writePaused!=nil{return ErrInitialWritePaused}\n if _,err:=j.db.Exec("INSERT INTO receipts VALUES (?,?)",id,payload);err!=nil{return err}');
});
edit(handoff,one=>{
  one('func (j *Journal) RotateAuthority(off bool)(stats rotationStats,err error){',`
func (j *Journal) RotateAuthority(off bool)(rotationStats,error){return j.RotateBothAuthorities(false,off)}
func (j *Journal) RotateBothAuthorities(initialOff,off bool)(stats rotationStats,err error){`);
  one('var p pendingPart\n\terr=func()error{',`
 var p pendingPart
 if initialOff{p,err=j.initialOutsideReceipt(&nextDB,newName,&stats)}else{
 err=func()error{`);
  one('}()\n\tif err!=nil{return stats,err}\n\tj.checkpoint("pending-published")',
      '}()\n }\n if err!=nil{return stats,err}\n j.checkpoint("pending-published")');
});
edit(cut,one=>one('_,err:=j.RotateAuthority(target=="final-before-disk"||target=="final-after-disk");must(t,err)',
  '_,err:=j.RotateBothAuthorities(target=="initial-before-disk"||target=="initial-after-disk",target=="final-before-disk"||target=="final-after-disk");must(t,err)'));
edit(store,one=>one('func (s *Store) PutBayesianJournal(ctx context.Context, entry model.BayesianJournalEntry) error {',`
func (s *Store) PutBayesianJournal(ctx context.Context, entry model.BayesianJournalEntry) error {
 for{
  err:=s.putBayesianJournalOnce(ctx,entry)
  if !errors.Is(err,journalgen.ErrInitialWritePaused){return err}
  if err=s.gen.WaitInitialWrite(ctx);err!=nil{return err}
 }
}
func (s *Store) putBayesianJournalOnce(ctx context.Context, entry model.BayesianJournalEntry) error {`));
edit(facade,one=>{
  one('ResearchRotateAuthority(off bool)','ResearchRotateAuthority(initialOff,off bool)');
  one('s.gen.RotateAuthority(off)','s.gen.RotateBothAuthorities(initialOff,off)');
});
edit(handler,one=>{
  one('"none","timer","gen-proof","gen-final"','"none","timer","gen-final","gen-initial"');
  one('backupMode=="gen-proof"||backupMode=="gen-final"','backupMode=="gen-final"||backupMode=="gen-initial"');
  one('f.db.ResearchRotateAuthority(backupMode=="gen-final")','f.db.ResearchRotateAuthority(backupMode=="gen-initial",true)');
  one('FINAL_AUTHORITY %s','INITIAL_AUTHORITY %s');
});
