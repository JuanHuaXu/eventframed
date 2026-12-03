import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [store,admission,test,handler]=process.argv.slice(2);
edit(store,one=>{
  one('writeMu      sync.RWMutex','writeMu researchCorpusGate');
  one('err=s.openGeneration(context.Background(),config.LabJournalMode=="generation-create")',
    's.writeMu.enableFair()\n err=s.openGeneration(context.Background(),config.LabJournalMode=="generation-create")');
});
edit(admission,one=>{
  one('AcquireNS int64 `json:"acquire_ns"`', 'AcquireNS int64 `json:"acquire_ns"`\n OuterQueuedNS int64 `json:"outer_queued_ns"`');
  one('if !retry{\n\t\ts.writeMu.Lock()\n\t\touter:=time.Now()',`
 if !retry{
  queue:=time.Now()
  s.writeMu.Lock()
  outer:=time.Now()
  trace.OuterQueuedNS=outer.Sub(queue).Nanoseconds()`);
  one('if s.writeMu.TryLock(){\n\t\t\touter:=time.Now()',`
  queued:=time.Now()
  e:=s.writeMu.LockContext(ctx)
  trace.OuterQueuedNS+=time.Since(queued).Nanoseconds()
  if e!=nil{
   trace.OuterMiss++
   trace.AcquireNS=time.Since(begin).Nanoseconds()
   return time.Time{},ErrPairAdmission
  }
  {
   outer:=time.Now()`);
  one('}else{trace.OuterMiss++}','}');
});
edit(test,one=>one('var s Store','var s Store\n s.writeMu.enableFair()'));
edit(handler,one=>{
  one('"none","timer","gen-proof","gen-try"','"none","timer","gen-proof","gen-fair","gen-fair-50"');
  one('backupMode=="gen-proof"||backupMode=="gen-try"','backupMode=="gen-proof"||backupMode=="gen-fair"||backupMode=="gen-fair-50"');
  one('admission,stop:=context.WithDeadline(budget,at.Add(25*time.Millisecond))',`
      limit:=25*time.Millisecond
      if backupMode=="gen-fair-50"{limit=50*time.Millisecond}
      admission,stop:=context.WithDeadline(budget,at.Add(limit))`);
  one('filepath.Base(b.bundle),backupMode=="gen-try",admit','filepath.Base(b.bundle),backupMode!="gen-proof",admit');
  one('FENCE_PAIRED %s','FAIR_PAIRED %s');
});
