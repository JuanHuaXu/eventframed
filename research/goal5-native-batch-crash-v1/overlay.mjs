import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit(dir+'handler_test.go',[
 [' closed bool\n jobs chan archiveJournalJob',' closed bool\n beforeCommit func(uint64)error\n afterCommit func(uint64)\n jobs chan archiveJournalJob'],
 ['afterStage func()error)(status','afterStage func(uint64)error)(status'],
 ['err=afterStage()','err=afterStage(counted.rows)'],
 ['apply:=func(jobs []archiveJournalJob,abort func()error)','apply:=func(jobs []archiveJournalJob,abort func(uint64)error)'],
 ['},func()error{return abort})','},func(uint64)error{return abort})'],
 ['archiveCommitReady(sqlCtx,jobs[:n],lockStart,locked,nil)',
  'archiveCommitReady(sqlCtx,jobs[:n],lockStart,locked,b.beforeCommit)\n  if b.afterCommit!=nil{b.afterCommit(rows)}'],
]);
const h=dir+'handler_load_test.go';
edit(h,[
 [' "github.com/JuanHuaXu/eventframed/internal/model"',
  ' "github.com/JuanHuaXu/eventframed/internal/model"\n "github.com/JuanHuaXu/eventframed/internal/store"'],
 ['[]string{"exactdirect-50","exactbatch-50","exactbatch-50","exactdirect-50","exactdirect-50","exactbatch-50","exactbatch-50","exactdirect-50"}',
  '[]string{"exactdirect-50","exactbatch-50","exactbatch-50","exactdirect-50"}'],
 ['"2801","2843","2851","2861"}[i/2]','"2879","2897"}[i/2]'],
 [' ReadyUS,AckUS int64',' EnterUS,ReadyUS,AckUS int64'],
 [' JournalBatch bool',' JournalBatch bool\n ChildOpenUS,FirstDispatchUS,FirstCaptureUS,FirstHandlerUS int64\n FirstCaptureAttempts int'],
 ['func handlerLoadChild(t *testing.T,root,phase string){',
  'func handlerLoadChild(t *testing.T,root,phase string){\n childEntered:=time.Now()\n if phase=="resumed"{fmt.Println("HANDLER_LOAD_ENTERED")}'],
 ['  fmt.Println("HANDLER_LOAD_READY")','  childOpenUS=time.Since(childEntered).Microseconds()\n  fmt.Println("HANDLER_LOAD_READY")'],
 [' childEntered:=time.Now()',' childEntered:=time.Now()\n var childOpenUS int64'],
 [' r.Startup=startup',' r.Startup=startup\n r.ChildOpenUS=childOpenUS'],
 ['   reply:=handlerLoadReply{result:"capacity_busy"}',
  '   first:=!printed&&label=="resumed"\n   began:=time.Now();var handlerTime time.Duration;attempts:=0\n   reply:=handlerLoadReply{result:"capacity_busy"}'],
 ['    code,fault,err:=handlerLoadCall(ctx,h,"/v1/turns:capture",q,&out)',
  '    hstart:=time.Now()\n    code,fault,err:=handlerLoadCall(ctx,h,"/v1/turns:capture",q,&out)\n    handlerTime+=time.Since(hstart);attempts++'],
 ['    if !printed&&label=="resumed"{fmt.Println("HANDLER_LOAD_FIRST_ACK");printed=true}',
  '    if first{\n     r.FirstDispatchUS=began.Sub(x.due).Microseconds();r.FirstHandlerUS=handlerTime.Microseconds();r.FirstCaptureUS=time.Since(x.due).Microseconds();r.FirstCaptureAttempts=attempts\n     fmt.Println("HANDLER_LOAD_FIRST_ACK");printed=true\n    }'],
 ['    if line=="HANDLER_LOAD_READY"','    if line=="HANDLER_LOAD_ENTERED"{result.EnterUS=time.Since(exit).Microseconds()}\n    if line=="HANDLER_LOAD_READY"'],
 ['func TestResearchArchiveHandlerLoad(t *testing.T){',
  'func TestResearchArchiveHandlerLoad(t *testing.T){\n if root:=os.Getenv("EF_READY_CUT_ROOT");root!=""{archiveReadyCutChild(t,root,os.Getenv("EF_READY_CUT_STAGE"));return}'],
 ['testArchiveReadyJournal(t)','testArchiveReadyJournal(t)\n testArchiveReadyCuts(t)'],
]);
writeFileSync(h,readFileSync(h,'utf8')+'\n'+readFileSync(new URL('./cuts.go.txt',import.meta.url),'utf8'));
