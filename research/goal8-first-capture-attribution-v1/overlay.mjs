import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {blocks} from './plan.mjs';
const [mode,file,other,last]=process.argv.slice(2);
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)});
  writeFileSync(f,s);
}
if(mode==='prepare'){
  edit(file,one=>{
    const a='sh "$restart_study/measure.sh" "$work" "$out" "$st"';
    one(a,`cp "$startup_study/marks.go.txt" "$st/research_startup_capture_marks.go"
node "$startup_study/overlay.mjs" apply "$st/research_capture_group.go" "$st/research_serial_restart_test.go"
${a}`);
  });
  edit(other,one=>{one('" -eq 32\n','" -eq 48\n');one('" -eq 4\n','" -eq 6\n');});
  edit(last,one=>one('ordinary=32 race=4','ordinary=48 race=6'));
}else{
  assert.equal(mode,'apply');
  edit(file,one=>{
    one('select {\n\tcase q.jobs <- job:',`startupCaptureTrace(ctx).mark(startupEnqueue)
 select {
	case q.jobs <- job:`);
    one('for first := range q.jobs {',`for first := range q.jobs {
  startupCaptureTrace(first.ctx).mark(startupPickup)`);
    one('s.writeMu.Lock()\n held:=time.Now()',`marks:=startupCaptureTrace(batch[0].ctx)
 if marks!=nil&&len(batch)!=1{panic("startup trace requires a single first Capture")}
 marks.mark(startupLockBegin)
 s.writeMu.Lock()
 held:=time.Now()`);
    one('s.eventMu.Lock()','s.eventMu.Lock()\n marks.mark(startupLocksReady)');
    one('before:=time.Now()\n   receipt,e:=s.db.WithTxReceipt','marks.mark(startupTxBegin)\n   before:=time.Now()\n   receipt,e:=s.db.WithTxReceipt');
    one('txNS=time.Since(before).Nanoseconds()','txNS=time.Since(before).Nanoseconds()\n   marks.mark(startupTxDone)');
    one('job.reply <- results[i]','startupCaptureTrace(job.ctx).mark(startupReply)\n  job.reply <- results[i]');
  });
  edit(other,one=>{
    one('func serialTimedRestart(t *testing.T,seed int64,width int,cut string){',
      'func serialTimedRestart(t *testing.T,seed int64,width int,cut,kind string,role int,traced bool){');
    one(`s.ResearchEnableCaptureQueue(4,nil)
 fresh:=serialRestartEvent(seed,timedRestartRows)
 ack,e:=s.Put(ctx,fresh,[]float32{1,0,0,0},fresh.ID)`,`var startup *startupCaptureMarks
 captureCtx:=ctx
 if traced{
  startup=&startupCaptureMarks{origin:started}
  captureCtx=context.WithValue(ctx,startupCaptureKey{},startup)
 }
 s.ResearchEnableCaptureQueue(4,nil)
 startup.mark(startupConfigured)
 fresh:=serialRestartEvent(seed,timedRestartRows)
 startup.mark(startupPut)
 ack,e:=s.Put(captureCtx,fresh,[]float32{1,0,0,0},fresh.ID)`);
    one(`v,e:=json.Marshal(map[string]any{"seed":seed,"width":width,"cut":cut,"open_ns":opened.Nanoseconds(),
  "ack_ns":ackTime.Nanoseconds(),"captures":timedRestartRows+1,"journals":16,"archive_restored":cut=="archive-sealed"})`,
      `result:=map[string]any{"seed":seed,"width":width,"cut":cut,"kind":kind,"role":role,"open_ns":opened.Nanoseconds(),
  "ack_ns":ackTime.Nanoseconds(),"captures":timedRestartRows+1,"journals":16,"archive_restored":cut=="archive-sealed"}
 if startup!=nil{result["marks_ns"]=startup.NS}
 v,e:=json.Marshal(result)`);
  });
  let source=readFileSync(other,'utf8');
  const start=source.indexOf('func TestResearchSerialTimedRestart(t *testing.T){');
  assert.ok(start>=0);
  const rows=blocks.flatMap(b=>b.pairs.flat()).map(r=>
    `{${r.seed},${r.width},"${r.cut}","${r.kind}",${r.role},${r.traced}}`).join(',\n  ');
  source=source.slice(0,start)+`func TestResearchSerialTimedRestart(t *testing.T){
 launches:=[]struct{seed int64;width int;cut,kind string;role int;traced bool}{
  ${rows},
 }
 if os.Getenv("EF_RESTART_MARGIN_RACE")=="1"{launches=launches[:6]}
 for _,r:=range launches{
  t.Run(fmt.Sprintf("%d/%s/%d",r.seed,r.kind,r.role),func(t *testing.T){
   serialTimedRestart(t,r.seed,r.width,r.cut,r.kind,r.role,r.traced)
  })
 }
}
`;
  writeFileSync(other,source);
}
