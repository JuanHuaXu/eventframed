import {readFileSync,writeFileSync} from 'node:fs';

function editSection(path,start,end,changes){
  const src=readFileSync(path,'utf8'), a=src.indexOf(start), b=src.indexOf(end,a+1);
  if(a<0||b<0)throw Error('Missing section: '+path);
  let s=src.slice(a,b);
  for(const [from,to] of changes){
    if(s.split(from).length!==2)throw Error('Nonunique anchor in '+path+': '+from);
    s=s.replace(from,to);
  }
  writeFileSync(path,src.slice(0,a)+s+src.slice(b));
}

const engine='research-native-db/internal/storage/singlefile/engine.go';
editSection(engine,'func (e *Engine) checkpointLocked()','func captureState(',[
  ['func (e *Engine) checkpointLocked() error {',`func (e *Engine) checkpointLocked() error {
 return e.labCheckpointTimed(nil)
}

func (e *Engine) labCheckpointTimed(trace func(string,time.Time,time.Time)) error {
 mark,finish:=labCloseSpans(trace,"checkpoint-setup")
 defer finish()`],
  ['\t// STEP 1: write snapshot chunk',' mark("checkpoint-snapshot")\n\t// STEP 1: write snapshot chunk'],
  ['\t// STEP 2: serialize and write index chunk',' mark("checkpoint-index")\n\t// STEP 2: serialize and write index chunk'],
  ['\t// STEP 3: write metapage',' mark("checkpoint-metapage")\n\t// STEP 3: write metapage'],
  ['\t// STEP 5: write header',' mark("checkpoint-header")\n\t// STEP 5: write header'],
  ['\t// Auto-compact when WAL bloat',' mark("checkpoint-finish")\n\t// Auto-compact when WAL bloat'],
  ['\t\tif err := e.compactFile();','  mark("checkpoint-compact")\n\t\tif err := e.compactFile();'],
]);
editSection(engine,'func (e *Engine) Close()','func (e *Engine) markDirtyLocked',[
  ['func (e *Engine) Close() error {',`func labCloseSpans(trace func(string,time.Time,time.Time), label string)(func(string),func()){
 if trace==nil{return func(string){},func(){}}
 start:=time.Now()
 mark:=func(next string){
  end:=time.Now()
  trace(label,start,end)
  start,label=end,next
 }
 return mark,func(){mark("")}
}

func (e *Engine) Close() error {
 return e.LabCloseTimed(nil)
}

func (e *Engine) LabCloseTimed(trace func(string,time.Time,time.Time)) error {
 mark,finish:=labCloseSpans(trace,"engine-flush")
 defer finish()`],
  ['\te.mu.Lock()',' mark("engine-lock")\n\te.mu.Lock()'],
  ['\t// Force a checkpoint',' mark("engine-checkpoint")\n\t// Force a checkpoint'],
  ['_ = e.checkpointLocked()','_ = e.labCheckpointTimed(trace)'],
  ['\t// Free all off-heap',' mark("engine-cleanup")\n\t// Free all off-heap'],
  ['\tif e.dirty {\n\t\tif err := e.file.Sync();',' mark("engine-fallback-sync")\n\tif e.dirty {\n\t\tif err := e.file.Sync();'],
  ['\te.closed.Store(true)',' mark("engine-file-close")\n\te.closed.Store(true)'],
]);
editSection('research-native-db/libravdb/database.go','func (db *Database) Close()','// Vacuum reclaims',[
  ['func (db *Database) Close() error {',`func (db *Database) Close() error {
 return db.LabCloseTimed(nil)
}

func (db *Database) LabCloseTimed(trace func(string,time.Time,time.Time)) error {`],
  ['\tif err := db.storage.Close(); err != nil {',` closeStorage:=db.storage.Close
 if s,ok:=db.storage.(*singlefile.Engine);ok&&trace!=nil{
  closeStorage=func()error{return s.LabCloseTimed(trace)}
 }
 if err := closeStorage(); err != nil {`],
]);
editSection('internal/store/libravdbstore/scoped_append_seal_batch_lab.go','func (o *labOverlapOwner) sealBatch','\ttimes.FenceUS',[
  ['\tif err = staged.Close(); err != nil {',` closeImage:=staged.Close
 if labWorkerSpans!=nil{
  closeImage=func()error{
   return staged.db.LabCloseTimed(func(label string,start,end time.Time){
    labWorkerRecord("close-detail",label,len(ids),start.Sub(labSlotOrigin).Nanoseconds(),end.Sub(labSlotOrigin).Nanoseconds())
   })
  }
 }
 if err = closeImage(); err != nil {`],
]);
