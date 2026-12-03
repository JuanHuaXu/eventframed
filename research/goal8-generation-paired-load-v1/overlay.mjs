import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);},(a,b,repl)=>{
    const p=s.indexOf(a),q=s.indexOf(b,p);assert.ok(p>=0&&q>p,a);s=s.slice(0,p)+repl+s.slice(q);
  });
  writeFileSync(f,s);
}
const [store,sqlite,inventory,handler]=process.argv.slice(2);
edit(store,one=>{
  one('"context"','"context"\n"github.com/JuanHuaXu/eventframed/internal/journalgen"');
  one('type Store struct {','type Store struct {\n gen *journalgen.Journal');
  one('switch config.LabJournalMode {',`
  generation,err:=s.generationMarker(context.Background())
  if err!=nil{_ =s.Close();return nil,err}
  if generation!=""&&config.LabJournalMode!="generation-open"{
   _ =s.Close()
   return nil,errors.New("generation-bound corpus requires its generation journal")
  }
  switch config.LabJournalMode {
  case "generation-create","generation-open":
   err=s.openGeneration(context.Background(),config.LabJournalMode=="generation-create")`);
  one('if s.splitJournal != nil {\n\t\tif z!=nil{z.InsertStart=t.Now()}',`
 if s.gen!=nil{
  if z!=nil{z.InsertStart=t.Now()}
  err:=s.gen.Put(recordID,encoded)
  if z!=nil{z.InsertEnd=t.Now()}
  return err
 }
 if s.splitJournal != nil {
  if z!=nil{z.InsertStart=t.Now()}`);
  one('if s.splitJournal != nil {return s.readSplitJournal', 'if s.gen!=nil||s.splitJournal != nil {return s.readSplitJournal');
  one('func (s *Store) Close() error {','func (s *Store) Close() error {\n if s.gen!=nil{return errors.Join(s.gen.Close(),s.db.Close())}');
  one('if s.splitJournal!=nil{return errors.New("bound journal requires paired backup")}',
      'if s.gen!=nil||s.splitJournal!=nil{return errors.New("bound journal requires paired backup")}');
});
edit(sqlite,one=>one('if s.splitJournal == nil {\n\t\tr, err := s.bayesian.Get',`
 if s.gen!=nil{
  b,err:=s.gen.Lookup(key)
  if errors.Is(err,sql.ErrNoRows){return "",libra.ErrRecordNotFound}
  return string(b),err
 }
 if s.splitJournal == nil {
  r, err := s.bayesian.Get`));
edit(inventory,one=>one('if s.splitJournal == nil {',`
 if s.gen!=nil{
  rows,err:=s.gen.Entries()
  if err!=nil{return nil,err}
  out:=make([]model.BayesianJournalEntry,0,len(rows))
  for id,raw:=range rows{
   var x model.BayesianJournalEntry
   if err=json.Unmarshal(raw,&x);err!=nil{return nil,err}
   if id!=bayesianJournalRecordID(x.TenantID,x.ID){return nil,errors.New("generation receipt identity mismatch")}
   out=append(out,x)
  }
  return out,nil
 }
 if s.splitJournal == nil {`));
edit(handler,(one,between)=>{
  one('"none","timer","quiet","fallback"','"none","timer","gen-only","gen-timer"');
  one('const journal="safe"',`
 journal:="safe"
 generation:=backupMode=="gen-only"||backupMode=="gen-timer"
 if generation{journal="generation"}`);
  one('cfg.LabJournalMode="safe-create"}','cfg.LabJournalMode="safe-create"}else if journal=="generation"{cfg.LabJournalMode="generation-create"}');
  one('f.cfg.LabJournalMode="safe-open"}','f.cfg.LabJournalMode="safe-open"}else if journal=="generation"{f.cfg.LabJournalMode="generation-open"}');
  one('var maint sync.WaitGroup\n if backupMode!="none"{',`
 var maint sync.WaitGroup
 var rotations []int64
 var rotateErr error
 if generation{
  maint.Add(1)
  go func(){
   defer maint.Done()
   for _,at:=range []time.Duration{795,2395,3995}{
    time.Sleep(time.Until(origin.Add(at*time.Millisecond)))
    start:=clock()
    if err:=f.db.ResearchRotateGeneration();err!=nil{rotateErr=err;return}
    rotations=append(rotations,clock()-start)
   }
  }()
 }
 if backupMode=="timer"||backupMode=="gen-timer"{`);
  one('b.bundle=filepath.Join(filepath.Dir(f.cfg.Path),fmt.Sprintf("timed-bundle-%d",i))',`
    b.bundle=filepath.Join(filepath.Dir(f.cfg.Path),fmt.Sprintf("timed-bundle-%d",i))
    if generation{b.bundle=filepath.Join(f.cfg.Path+".generations",fmt.Sprintf("backup-timed-%d",i))}`);
  one('held,err:=f.db.ResearchClonePairWait(ctx,b.bundle,func()error{','admit:=func()error{');
  one('n,err:=stagedBytes(b.bundle)',`
      var n int64
      var err error
      if generation{
       for _,name:=range []string{"corpus.libra","active.sqlite"}{
        info,e:=os.Stat(filepath.Join(b.bundle,name))
        if e!=nil{return e}
        n+=info.Size()
       }
      }else{n,err=stagedBytes(b.bundle)}`);
  between('switch backupMode{','if err!=nil{return err}\n      if err=budget.Err()',`
      err=waitSealTimer(budget,at.Add(65*time.Millisecond))
      `);
  one('})\n     b.Held=int64(held)',`
     }
     var held time.Duration
     var err error
     if generation{_,held,err=f.db.ResearchGenerationPair(ctx,filepath.Base(b.bundle),admit)
     }else{held,err=f.db.ResearchClonePairWait(ctx,b.bundle,admit)}
     b.Held=int64(held)`);
  one('case err==nil: b.Status="sealed"', 'case err==nil: b.Status="sealed"\n     case errors.Is(err,libravdbstore.ErrGenerationPending): b.Status="pending";b.Clean=true');
  one('for _,b:=range backups{\n  if b.Err!=""',`
 if rotateErr!=nil{t.Fatal(rotateErr)}
 for _,b:=range backups{
  if b.Status=="pending"{if _,err:=os.Lstat(b.bundle);!errors.Is(err,os.ErrNotExist){t.Fatal("pending backup created a bundle")}}
  if b.Err!=""`);
  one('restored,e:=libravdbstore.ResearchRestorePair(bundle,filepath.Join(filepath.Dir(f.cfg.Path),fmt.Sprintf("restored-%d",i)),f.cfg)',`
 dest:=filepath.Join(filepath.Dir(f.cfg.Path),fmt.Sprintf("restored-%d",i))
 var restored *libravdbstore.Store
 var e error
 if generation{restored,e=f.db.ResearchRestoreGenerationPair(filepath.Base(bundle),dest,f.cfg)
 }else{restored,e=libravdbstore.ResearchRestorePair(bundle,dest,f.cfg)}`);
  one('"maintenance":backupMode,"backups":backups,','"maintenance":backupMode,"backups":backups,"rotations":rotations,');
  one('REPEATED_SEALS %s','GEN_PAIRED %s');
});
