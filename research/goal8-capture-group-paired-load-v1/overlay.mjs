import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(file,fn){
  let s=readFileSync(file,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);},
    (a,b)=>{assert.ok(s.includes(a),a);s=s.replaceAll(a,()=>b);});
  writeFileSync(file,s);
}
const [mode,...args]=process.argv.slice(2);
if(mode==='prepare'){
  edit(args[0],one=>{
    one('gofmt -w internal/journalgen sqlite/research_sync_darwin.go libc/research_sync_darwin.go',`cp "$oldQueue/research_capture_queue.go.txt" "$st/research_capture_group.go"
cp "$oldQueue/research_capture_queue_test.go.txt" "$st/research_capture_group_test.go"
cp "$group/cuts.go.txt" "$st/research_capture_group_cuts_test.go"
node "$group/overlay.mjs" apply "$st/store.go" "$st/research_capture_group.go" "$st/research_capture_group_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/journalgen sqlite/research_sync_darwin.go libc/research_sync_darwin.go`);
    one("'TestHandlerAuditTrace/^burst$/^256019$'",
      "'TestHandlerAuditTrace/^burst$/^108761$'");
    one('writeFileSync(out,s,{flag:\'wx\'});',`s=s.replaceAll('InitialHandoffWaitDoesNotHoldCorpus)$','InitialHandoffWaitDoesNotHoldCorpus|ResearchCaptureQueueGroupLifecycle|ResearchCaptureGroupProcessCuts)$');
writeFileSync(out,s,{flag:'wx'});`);
  });
  process.exit(0);
}
assert.equal(mode,'apply');
const [store,queue,tests,handler]=args;
edit(store,one=>{
  one('type Store struct {','type Store struct {\n captureGroup *captureGroupQueue\n captureCut func(string)');
  one('func (s *Store) Put(ctx context.Context, event model.Event, vector []float32, digest string) (store.PutResult, error) {',
    `func (s *Store) Put(ctx context.Context, event model.Event, vector []float32, digest string) (store.PutResult, error) {
 if s.captureGroup!=nil{return s.captureGroup.submit(ctx,event,vector,digest)}`);
  one('func (s *Store) Close() error {','func (s *Store) Close() error {\n if s.captureGroup!=nil{s.captureGroup.close()}');
});
edit(queue,one=>{
  one('\n\t"github.com/JuanHuaXu/eventframed/internal/researchtiming"','');
  one('\n\tqueued             time.Time','');
  one('reply: make(chan captureGroupResult, 1), queued: time.Now()}','reply: make(chan captureGroupResult, 1)}');
  one(`\t\tif r.err == nil {
\t\t\tresearchtiming.Add(ctx, fmt.Sprintf("capture_group_reply_%d", r.size), job.queued)
\t\t}
`,'');
  one('type captureGroupQueue struct {',`type ResearchCaptureReceipt struct{
 LSN uint64 \`json:"lsn"\`
 Version uint64 \`json:"version"\`
 IDs []string \`json:"ids"\`
 HoldNS int64 \`json:"hold_ns"\`
 TxNS int64 \`json:"tx_ns"\`
}
type captureGroupQueue struct {
 limit int
 publish func(ResearchCaptureReceipt)`);
  one('func newCaptureGroupQueue(s *Store) *captureGroupQueue {\n\tq := &captureGroupQueue{jobs:',
    `// ResearchEnableCaptureQueue is called once before starting live fixture workers.
func (s *Store) ResearchEnableCaptureQueue(limit int,publish func(ResearchCaptureReceipt)){
 if s.captureGroup!=nil||limit<1||limit>captureGroupLimit||s.config.Quantization!="none"{panic("invalid lab capture queue")}
 q:=&captureGroupQueue{limit:limit,publish:publish,jobs:`);
  one('go q.run(s)\n\treturn q','s.captureGroup=q\n go q.run(s)');
  one('for n < len(batch) {','for n < q.limit {');
  one('s.writeMu.Lock()','s.writeMu.Lock()\n held:=time.Now()');
  one('\n\tvar collections [captureGroupLimit]*libra.Collection','');
  one('\n\t\tcollections[i] = coll','');
  one('next := s.snapshot','next := s.snapshot\n if uint64(newCount)>^uint64(0)-next.RuntimeVersion||uint64(newCount)>^uint64(0)-next.EvidenceEpoch{\n e:=errors.New("capture version exhausted");for _,job:=range batch{job.reply<-captureGroupResult{err:e}};return e\n }');
  one('var groupErr, uncertain error','var groupErr, uncertain error\n var lsn uint64\n var txNS int64');
  one('groupErr = s.db.WithTx(ctx, func(tx libra.Tx) error {',`
   before:=time.Now()
   receipt,e:=s.db.WithTxReceipt(ctx, func(tx libra.ReceiptTx) error {`);
  one('staged = true\n\t\t\t\treturn nil','staged = true\n if s.captureCut!=nil{s.captureCut("before-commit")}\n return nil');
  one('if groupErr != nil && (staged || errors.Is(groupErr, libra.ErrTxRollbackFailed)) {',`
   txNS=time.Since(before).Nanoseconds()
   groupErr=e
   lsn=receipt.CommitLSN
   if groupErr==nil&&lsn==0{groupErr=errors.New("committed without exact LSN")}
   if groupErr==nil&&s.captureCut!=nil{s.captureCut("after-commit")}
   if groupErr != nil && (staged || errors.Is(groupErr, libra.ErrTxRollbackFailed)) {`);
  one('\n\t\t\t\ts.noteWarmCapture(ctx, collections[j], job.tenant, job.id, job.at)','');
  one(`\t\t} else if uncertain != nil {
\t\t\tfor _, j := range newRows[:newCount] {
\t\t\t\ts.dropWarmAvailability(batch[j].tenant)
\t\t\t}
\t\t}`,`
   if s.captureGroup.publish!=nil{
    ids:=make([]string,0,newCount)
    for _,j:=range newRows[:newCount]{ids=append(ids,batch[j].id)}
    s.captureGroup.publish(ResearchCaptureReceipt{lsn,next.RuntimeVersion,ids,time.Since(held).Nanoseconds(),txNS})
   }
  }`);
});
edit(tests,one=>{
  one('ResearchCaptureGroup: true, ResearchAsOfFilter: true, ResearchAsOfWarm: true','LabJournalMode:"generation-create"');
  one('q := s.captureGroup','s.ResearchEnableCaptureQueue(4,nil)\n q := s.captureGroup');
  one('s, err = Open(cfg)','cfg.LabJournalMode="generation-open"\n s, err = Open(cfg)');
});
edit(handler,one=>{
  one('"context"','"context"\n "strings"');
  one('256019,852089','108761,699281');
  one('seed==852089','seed==699281');
  one('"none","timer","gen-only","gen-initial"','"single","group","single-backup","group-backup"');
  one('generation:=backupMode=="gen-only"||backupMode=="gen-initial"','generation:=true');
  one('if backupMode=="timer"||backupMode=="gen-initial"{','if strings.HasSuffix(backupMode,"-backup"){');
  one('RECEIPT_SYNC %s','CAPTURE_GROUP %s');
  one('dispatch(caps, 1, 32,',`type publication struct{
  libravdbstore.ResearchCaptureReceipt
  At int64 \`json:"at"\`
 }
 var receipts []publication
 byID:=make(map[string]publication)
 limit:=1
 if strings.HasPrefix(backupMode,"group"){limit=4}
 f.db.ResearchEnableCaptureQueue(limit,func(c libravdbstore.ResearchCaptureReceipt){
  custody.Lock()
  defer custody.Unlock()
  if c.LSN<=published.Load(){panic("nonmonotone exact LSN")}
  p:=publication{c,clock()}
  for _,id:=range c.IDs{if _,ok:=byID[id];ok{panic("unexpected duplicate publication")};byID[id]=p}
  receipts=append(receipts,p)
  published.Store(c.LSN)
 })
 dispatch(caps, 4, 32,`);
  one(`lsn, e := f.view.Latest(ctx)
\t\tif e != nil {
\t\t\tr.Status = 500
\t\t\treturn
\t\t}
\t\tcustody.Lock()
\t\tpublished.Store(lsn)
\t\tr.Published = clock()
\t\tr.LSN = lsn`,`
  custody.Lock()
  p,ok:=byID[id]
  if !ok||p.Version!=res.Snapshot.RuntimeVersion||p.At>r.Done{r.Status=500}
  r.Published=p.At
  r.LSN=p.LSN`);
  one('lsn = c.LSN','if c.LSN>lsn{lsn=c.LSN}');
  one('"maintenance":backupMode,"backups":backups,','"maintenance":backupMode,"backups":backups,"capture_receipts":receipts,');
});
