import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,fn){
  let s=readFileSync(path,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
const [journal,trace,store,handler,test]=process.argv.slice(2);
edit(journal,one=>{
  one('func (j *Journal) Put(id string,payload []byte)error{\n\tj.mu.Lock()',`
type ReceiptWork struct{
 QueueNS int64
 CommitNS int64
 WitnessNS int64
}
func (j *Journal) Put(id string,payload []byte)error{return j.PutMeasured(id,payload,nil)}
func (j *Journal) PutMeasured(id string,payload []byte,work *ReceiptWork)error{
 var began time.Time
 if work!=nil{began=time.Now()}
 j.mu.Lock()
 if work!=nil{work.QueueNS=time.Since(began).Nanoseconds()}`);
  one('if _,err:=j.db.Exec("INSERT INTO receipts VALUES (?,?)",id,payload);err!=nil{return err}',`
 if work!=nil{began=time.Now()}
 _,err:=j.db.Exec("INSERT INTO receipts VALUES (?,?)",id,payload)
 if work!=nil{work.CommitNS=time.Since(began).Nanoseconds()}
 if err!=nil{return err}`);
  one('j.activeWitness.add(id,payload)','if work!=nil{began=time.Now()}\n j.activeWitness.add(id,payload)\n if work!=nil{work.WitnessNS=time.Since(began).Nanoseconds()}');
});
edit(trace,one=>{
  one('type ResearchFGSpan struct {',`
type ResearchFGWait struct{
 Start int64 \`json:"start"\`
 End int64 \`json:"end"\`
}
type ResearchFGSpan struct {
 JournalQueueNS int64 \`json:"journal_queue_ns,omitempty"\`
 JournalCommitNS int64 \`json:"journal_commit_ns,omitempty"\`
 WitnessNS int64 \`json:"witness_ns,omitempty"\`
 Paused bool \`json:"paused,omitempty"\``);
  one('type ResearchFGTrace struct {','type ResearchFGTrace struct {\n Waits []ResearchFGWait `json:"waits,omitempty"`');
});
edit(store,one=>{
  one('if err=s.gen.WaitInitialWrite(ctx);err!=nil{return err}',`
  tr,_:=ctx.Value(fgTraceKey{}).(*ResearchFGTrace)
  var wait ResearchFGWait
  if tr!=nil{wait.Start=tr.Now()}
  err=s.gen.WaitInitialWrite(ctx)
  if tr!=nil{wait.End=tr.Now();tr.Waits=append(tr.Waits,wait)}
  if err!=nil{return err}`);
  one('err:=s.gen.Put(recordID,encoded)',`
  var w *journalgen.ReceiptWork
  if z!=nil{w=&journalgen.ReceiptWork{}}
  err:=s.gen.PutMeasured(recordID,encoded,w)
  if z!=nil{
   z.JournalQueueNS=w.QueueNS
   z.JournalCommitNS=w.CommitNS
   z.WitnessNS=w.WitnessNS
   z.Paused=errors.Is(err,journalgen.ErrInitialWritePaused)
  }`);
});
edit(handler,one=>{
  one('669241,905417','807317,964657');
  one('seed==905417','seed==964657');
  one('INITIAL_AUTHORITY %s','RECEIPT_FRESH %s');
});
edit(test,one=>{
  one('go func(){written<-s.PutBayesianJournal(ctx,late)}()',`
 begin:=time.Now()
 trace:=&ResearchFGTrace{Now:func()int64{return time.Since(begin).Nanoseconds()}}
 go func(){written<-s.PutBayesianJournal(WithResearchFGTrace(ctx,trace),late)}()`);
  one('if e=<-written;e!=nil{t.Fatal(e)}',`
 if e=<-written;e!=nil{t.Fatal(e)}
 if len(trace.Waits)!=1||trace.Waits[0].End<trace.Waits[0].Start||len(trace.Journals)!=2||
  !trace.Journals[0].Paused||trace.Journals[1].JournalCommitNS<=0{
  t.Fatalf("missing receipt pause or commit evidence: %+v",trace)
 }`);
});
