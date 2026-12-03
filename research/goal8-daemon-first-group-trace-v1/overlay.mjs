import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,f){
  let s=readFileSync(file,'utf8');
  f((a,b)=>{assert.equal(s.split(a).length,2,file+': '+a);s=s.replace(a,()=>b);});
  writeFileSync(file,s);
}
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const a=String.raw`node "$checkpointStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`cp "$groupStudy/probe.go.txt" libra/internal/storage/research_capture_clock.go\nnode "$groupStudy/overlay.mjs" apply\n`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('internal/labboot/boot.go',one=>{
    const a='func Mark(name string){';
    one(a,`func Active() bool {
 if !enabled{return false}
 mu.Lock()
 defer mu.Unlock()
 return !emitted
}

`+a);
  });
  edit('internal/store/libravdbstore/research_capture_group.go',one=>{
    one('"context"','"context"\n "github.com/JuanHuaXu/eventframed/internal/labboot"');
    for(const [label,a] of [
      ['capture_submit','meta, err := captureMetadata(event, digest)'],
      ['capture_queued','case q.jobs <- job:'],
      ['capture_pickup','batch := [captureGroupLimit]captureGroupJob{first}'],
      ['group_tx_begin','receipt,e:=s.db.WithTxReceipt(ctx, func(tx libra.ReceiptTx) error {'],
      ['group_tx_end','txNS=time.Since(before).Nanoseconds()'],
      ['group_publish','for i, job := range batch {\n\t\tif results[i].err == nil {'],
    ]) one(a,`labboot.Mark("${label}")\n `+a);
    // Mark before the send attempt so worker pickup cannot predate the marker.
    one('select {\n\tlabboot.Mark("capture_queued")\n case q.jobs <- job:', 'labboot.Mark("capture_queued")\n select {\n case q.jobs <- job:');
    const r='case r := <-job.reply:';
    one(r,r+'\n labboot.Mark("capture_reply")');
    const c='ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)\n\tdefer cancel()';
    one(c,c+`
 labboot.Mark("capture_store_locked")
 if labboot.Active(){ctx=libra.ResearchCaptureContext(ctx,labboot.Mark)}`);
  });
  const tx='libra/libravdb/tx.go';
  edit(tx,one=>{
    const a='func (db *Database) commitTxWithGraphReceipt(';
    one(a,`func ResearchCaptureContext(ctx context.Context, mark func(string)) context.Context{
 return storage.WithResearchCaptureClock(ctx,mark)
}

`+a);
  });
  let s=readFileSync(tx,'utf8');
  const txStart=s.indexOf('func (db *Database) commitTxWithGraphReceipt(');
  assert.ok(txStart>=0);
  const txNext=s.indexOf('\nfunc ',txStart+5);
  assert.ok(txNext>txStart);
  const txBody=s.slice(txStart,txNext);
  let t=txBody;
  for(const [label,a] of [
    ['tx_state_begin','state, err := buildTransactionState(ctx, collections, names, ops)'],
    ['tx_index_prepare','preparedDeltas, deltaCollections, err := state.prepareIndexDeltas(ctx, names)'],
    ['tx_index_build','newIndexes, err := state.buildIndexes(ctx, rebuildNames, db.logger)'],
    ['tx_storage_begin','var commitLSN uint64'],
    ['tx_storage_durable','// Storage is durable at this point.'],
    ['tx_publish_end','// Publish graph topology in-memory after durable WAL success.'],
  ]){
    assert.equal(t.split(a).length,2,label);
    t=t.replace(a,`storage.ResearchCaptureMark(ctx,"${label}")\n `+a);
  }
  writeFileSync(tx,s.slice(0,txStart)+t+s.slice(txNext));
  const engine='libra/internal/storage/singlefile/engine.go';
  s=readFileSync(engine,'utf8');
  const i=s.indexOf('func (e *Engine) commitTx(ctx ');
  const j=s.indexOf('\nfunc ',i+5);
  assert.ok(i>=0&&j>i);
  t=s.slice(i,j);
  for(const [a,b] of [
    ['written, err := e.appendTransactionLocked(frames)','storage.ResearchCaptureMark(ctx,"wal_append_begin")\n written, err := e.appendTransactionLocked(frames)\n storage.ResearchCaptureMark(ctx,"wal_append_end")'],
    ['if err := e.syncWALLocked(); err != nil {','syncErr:=e.syncWALLocked()\n storage.ResearchCaptureMark(ctx,"wal_sync_end")\n if err := syncErr; err != nil {'],
    ['return e.maybeCheckpointLocked()','storage.ResearchCaptureMark(ctx,"auto_checkpoint_begin")\n checkpointErr:=e.maybeCheckpointLocked()\n storage.ResearchCaptureMark(ctx,"auto_checkpoint_end")\n return checkpointErr'],
  ]){
    assert.equal(t.split(a).length,2,a);
    t=t.replace(a,()=>b);
  }
  writeFileSync(engine,s.slice(0,i)+t+s.slice(j));
}
