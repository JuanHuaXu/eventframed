import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes,start='',end=''){
  const text=readFileSync(path,'utf8'), a=start?text.indexOf(start):0;
  const b=end?text.indexOf(end,a+1):text.length;
  if(a<0||b<0)throw Error('Missing section: '+path);
  let s=text.slice(a,b);
  for(const [old,next] of changes){
    if(s.split(old).length!==2)throw Error('Nonunique anchor: '+path+' '+old);
    s=s.replace(old,next);
  }
  writeFileSync(path,text.slice(0,a)+s+text.slice(b));
}

const native='research-native-db/';
const store='internal/store/libravdbstore/';
edit(native+'internal/storage/singlefile/engine.go',[
 ['func (e *Engine) Close() error {',`// labCheckpointPrivateLocked is for an exclusive, unpublished image.
// No reader may trust this file before the final sync and independent reopen.
func(e *Engine) labCheckpointPrivateLocked(step func(string)error)error{
 if e.checkpointSyncFn!=nil{return errors.New("private checkpoint refuses another sync hook")}
 calls:=0
 e.checkpointSyncFn=func(file *os.File)error{
  calls++
  if calls==1{return nil}
  if calls!=2{return fmt.Errorf("unexpected private checkpoint sync %d",calls)}
  if err:=step("before-sync");err!=nil{return err}
  if err:=file.Sync();err!=nil{return err}
  return step("after-sync")
 }
 defer func(){e.checkpointSyncFn=nil}()
 if err:=e.checkpointLocked();err!=nil{return err}
 if calls!=2{return fmt.Errorf("expected two checkpoint stages, got %d",calls)}
 return nil
}

func (e *Engine) Close() error {return e.labClose(nil)}

func(e *Engine) LabClosePrivateImage(step func(string)error)error{
 if step==nil{return errors.New("private close requires a stage witness")}
 return e.labClose(step)
}

func (e *Engine) labClose(privateStep func(string)error) (retErr error) {`],
 ['_ = e.flushBatch()',`flushErr:=e.flushBatch()
 if privateStep!=nil{defer func(){retErr=errors.Join(retErr,flushErr)}()}`],
 ['_ = e.checkpointLocked()',`if privateStep==nil{_ = e.checkpointLocked()}else{
   checkpointErr:=e.labCheckpointPrivateLocked(privateStep)
   defer func(){retErr=errors.Join(retErr,checkpointErr)}()
  }`],
 ['\t\te.indexProvider = savedProvider\n\t}',`\t\te.indexProvider = savedProvider
 }else if privateStep!=nil{
  defer func(){retErr=errors.Join(retErr,errors.New("private checkpoint expected dirty image"))}()
 }`],
],'func (e *Engine) Close()','func (e *Engine) markDirtyLocked');

edit(native+'libravdb/database.go',[
 ['func (db *Database) Close() error {',`func (db *Database) Close() error {return db.labClose(nil)}

func(db *Database) LabClosePrivateImage(step func(string)error)error{
 if step==nil{return errors.New("private close requires a stage witness")}
 return db.labClose(step)
}

func (db *Database) labClose(privateStep func(string)error) error {`],
 ['\tif err := db.storage.Close(); err != nil {',` closeStorage:=db.storage.Close
 if privateStep!=nil{
  if engine,ok:=db.storage.(*singlefile.Engine);ok{
   closeStorage=func()error{return engine.LabClosePrivateImage(privateStep)}
  }else{
   errors=append(errors,fmt.Errorf("private close requires singlefile storage"))
  }
 }
 if err := closeStorage(); err != nil {`],
],'func (db *Database) Close()','// Vacuum reclaims');

edit(store+'scoped_append_seal_batch_lab.go',[
 ['\t"errors"','\t"errors"\n "fmt"'],
 ['\tvar times labBatchTimes',` var times labBatchTimes
 gate,_:=ctx.Value(labLiveEightKey{}).(*labLiveEightGate)
 privateSync:=os.Getenv("EF_LAB_PRIVATE_SYNC")=="1"&&len(ids)==8&&gate.ready()&&!abort
 usedPrivate:=false`],
 ['\tif err = staged.Close(); err != nil {',` closeImage:=staged.Close
 if privateSync{
  closeImage=func()error{
   return staged.db.LabClosePrivateImage(func(stage string)error{
    labCut(filepath.Dir(o.l.corpus.config.Path),"private",stage,key)
    if stage=="before-sync"&&os.Getenv("EF_LAB_PRIVATE_SYNC_FAIL")=="1"{
     return errors.New("synthetic private sync failure")
    }
    return nil
   })
  }
 }
 if err = closeImage(); err != nil {`],
 ['\tsample.mark("close")',' usedPrivate=privateSync\n\tsample.mark("close")'],
 ['\tpublished = true','\tpublished = true\n if usedPrivate{fmt.Fprintln(os.Stderr,"LAB_PRIVATE_SYNC_VERIFIED 8")}'],
]);

edit(store+'research_full_backlog_restart_test.go',[
 ['"EF_LAB_CAPTURE_OFFER_TRACE=0")','"EF_LAB_CAPTURE_OFFER_TRACE=0","EF_LAB_PRIVATE_SYNC=0")'],
 ['if arm=="trace"&&recovering{c.Env=append(c.Env,"EF_LAB_CAPTURE_OFFER_TRACE=1")}',
  'if arm=="trace"&&recovering{c.Env=append(c.Env,"EF_LAB_PRIVATE_SYNC=1")}'],
]);

edit(store+'research_eight_reclaim_crash_test.go',[
 ['[]string{"seal:before",','[]string{"private:before-sync","private:after-sync","private:failed-sync","seal:before",'],
 ['"EF_MANIFEST_JOURNAL_MODE=WAL",','"EF_MANIFEST_JOURNAL_MODE=WAL","EF_LAB_PRIVATE_SYNC=1",'],
 ['\t\t\tlogPath :=',`   if phase=="private:failed-sync"{
    c:=child("0","")
    c.Env=append(c.Env,"EF_LAB_PRIVATE_SYNC_FAIL=1")
    out,err:=c.CombinedOutput()
    if err!=nil{t.Fatalf("failed-sync guard: %v\\n%s",err,out)}
    t.Logf("PRIVATE_SYNC_FAILURE_GUARD\\n%s",out)
    return
   }
   logPath :=`],
 ['\tseal := func() {',` gate:=&labLiveEightGate{}
 gate.permit(1,false)
 ctx=context.WithValue(ctx,labLiveEightKey{},gate)
 seal := func() {`],
 ['\t\tseal()\n\t\tif err = o.labReclaimPair',`  if phase=="private:failed-sync"{
   if _,err=o.sealBatch(ctx,ids,false);err==nil||!strings.Contains(err.Error(),"synthetic private sync failure"){
    t.Fatal("wanted failed finalization before publication",err)
   }
   for _,id:=range ids{
    var loc string
    if err=l.side.QueryRowContext(ctx,"SELECT location FROM lab_append_rows WHERE id=?",id).Scan(&loc);err!=nil||loc!="append"{
     t.Fatal("failed finalization changed authority",id,loc,err)
    }
   }
   appendAll(true)
   t.Log("PRIVATE_SYNC_FAILURE_EXACT receipts=8 manifest=append")
   return
  }
  seal()
  if err = o.labReclaimPair`],
 ['case "seal:before", "seal:during":','case "private:before-sync","private:after-sync","seal:before", "seal:during":'],
 ['"syscall"','"syscall"\n "strings"'],
]);
