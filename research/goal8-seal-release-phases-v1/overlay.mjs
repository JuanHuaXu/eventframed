import {readFileSync,writeFileSync} from 'node:fs';

const path='internal/store/libravdbstore/scoped_append_seal_batch_lab.go';
let source=readFileSync(path,'utf8');
function insert(anchor,code,after=false){
  if(source.split(anchor).length!==2)throw Error('Nonunique seal anchor: '+anchor);
  source=source.replace(anchor,after?anchor+code:code+anchor);
}
insert('\tvar times labBatchTimes\n',` sealAt:=labWorkerNow()
 sealLabel:="entry"
 sealMark:=func(next string){
  at:=labWorkerNow()
  labWorkerRecord("seal-detail",sealLabel,len(ids),sealAt,at)
  sealAt,sealLabel=at,next
 }
 defer func(){labWorkerFinish("seal-detail",sealLabel,len(ids),sealAt)}()
`,true);
insert('\tstarted := time.Now()\n',' sealMark("owner-queue")\n');
insert('\to.mu.Lock()\n\theld, reserved := true, false\n',' sealMark("source")\n',true);
insert(' adopted:=false\n',' sealMark("adopt")\n');
insert(' staged, err := o.labOpenStagedImage(ctx,cfg)\n',' sealMark("image-open")\n');
insert(' if err=labWriteImage(ctx,staged,sources);err!=nil{\n',' sealMark("image-write")\n');
insert('\tif err = staged.Close(); err != nil {\n',' sealMark("image-close")\n');
insert(' sealed, err := Open(cfg)\n',' sealMark("reopen")\n');
insert('\tstatus, err := sealed.Stats(ctx)\n',' sealMark("verify")\n');
insert(' labCut(filepath.Dir(o.l.corpus.config.Path),"seal","before",key)\n',' sealMark("fence-queue")\n');
insert('\tfence := time.Now()\n',' sealMark("fence-digest")\n',true);
insert('\ttx, err := o.l.side.BeginTx(ctx, nil)\n',' sealMark("manifest-rows")\n');
insert('\tif err = tx.Commit(); err != nil {\n',' sealMark("manifest-commit")\n');
insert('\tlabCut(filepath.Dir(o.l.corpus.config.Path),"seal","after",key)\n',' sealMark("install")\n');
writeFileSync(path,source);
