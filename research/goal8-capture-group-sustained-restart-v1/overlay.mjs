import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [mode,file,audit,journal]=process.argv.slice(2);
if(mode==='prepare'){
  edit(file,one=>{
    one('\ngofmt -w internal/journalgen sqlite/research_sync_darwin.go libc/research_sync_darwin.go',`
cp "$soak/restart.go.txt" "$st/research_capture_timed_restart_test.go"
node "$soak/overlay.mjs" apply internal/handleraudit/handler_test.go "$st/research_audit_probe.go" internal/journalgen/journal.go
gofmt -w internal/journalgen sqlite/research_sync_darwin.go libc/research_sync_darwin.go`);
    one('ResearchCaptureGroupProcessCuts)$\');',
      "ResearchCaptureGroupProcessCuts|ResearchCaptureTimedRestart)$');");
    one("writeFileSync(out,s,{flag:'wx'});",`if(mode==="inner"){
s=s.replace('^108761$', '^599881$');
s=s.replaceAll('-timeout=5m','-timeout=10m');
const raceLine=/^.*go test.*-race.*TestHandlerAuditTrace.*$/gm;
assert.equal([...s.matchAll(raceLine)].length,1,"clustered race runner");
s=s.replace(raceLine,line=>"EF_CAPTURE_SOAK_RACE=1 "+line);
if(process.env.EF_CAPTURE_SOAK_RACE_ONLY==="1"){
 const nl=String.fromCharCode(10);
 s=s.split(nl).filter(line=>!line.includes("go test")||line.includes("-race")).join(nl);
}
}
writeFileSync(out,s,{flag:'wx'});`);
  });
  process.exit(0);
}
assert.equal(mode,'apply');
edit(audit,one=>one('len(rows) == 192','len(rows) == 512'));
edit(journal,one=>{
  one('func collect(db *sql.DB,owner string,to map[string][]byte)error{',`
type ResearchRestoreBudget struct{Rows int; Bytes int64}
func (e *ResearchRestoreBudget) Error()string{return "archive exceeds restore budget"}
func collect(db *sql.DB,owner string,to map[string][]byte)error{`);
  one('return errors.New("archive exceeds restore budget")','return &ResearchRestoreBudget{Rows:len(to)+1,Bytes:*used}');
});
edit(file,one=>{
  one('"context"','"context"\n "github.com/JuanHuaXu/eventframed/internal/journalgen"');
  one('for _,arrival:=range []string{"steady","burst"}{',
    'arrivals:=[]string{"mixed"}\n if os.Getenv("EF_CAPTURE_SOAK_RACE")=="1"{arrivals=[]string{"burst"}}\n for _,arrival:=range arrivals{');
  one('108761,699281','599881,149927');
  one('seed==699281','seed==149927');
  one('30*time.Second)\n\tdefer cancel()\n\tf := setupJournal','120*time.Second)\n\tdefer cancel()\n\tf := setupJournal');
  one('caps := make([]observation, 240)',`
 blocks:=1
 if arrival=="mixed"{blocks=4}
 clustered:=func(block int)bool{
  if arrival=="burst"{return true}
  start:=0
  if seed==149927{start=1}
  return (block+start)%2==1
 }
 caps := make([]observation, 240*blocks)`);
  one('make([]observation, 600)','make([]observation, 600*blocks)');
  one('make([]observation, 72)','make([]observation, 72*blocks)');
  one(`if arrival == "burst" {
\t\t\treturn time.Duration(i/4)*100*time.Millisecond + time.Duration(i%4)*2*time.Millisecond
\t\t}
\t\treturn time.Duration(i) * 25 * time.Millisecond`,`
  block,j:=i/240,i%240
  origin:=time.Duration(block)*6*time.Second
  if clustered(block){return origin+time.Duration(j/4)*100*time.Millisecond+time.Duration(j%4)*2*time.Millisecond}
  return origin+time.Duration(j)*25*time.Millisecond`);
  one(`if arrival == "burst" {
\t\t\treturn time.Duration(i/10)*100*time.Millisecond + time.Duration(i%10)*2*time.Millisecond + time.Millisecond
\t\t}
\t\treturn time.Duration(i)*10*time.Millisecond + time.Millisecond`,`
  block,j:=i/600,i%600
  origin:=time.Duration(block)*6*time.Second
  if clustered(block){return origin+time.Duration(j/10)*100*time.Millisecond+time.Duration(j%10)*2*time.Millisecond+time.Millisecond}
  return origin+time.Duration(j)*10*time.Millisecond+time.Millisecond`);
  one('asOf := f.base.Add(time.Duration(46+i%50) * time.Second)',
      'asOf := f.base.Add(time.Duration(46+(i/600)*240+i%50) * time.Second)');
  one('var rotations []int64',`
 schedule:=func(points ...time.Duration)[]time.Duration{
  out:=make([]time.Duration,0,len(points)*blocks)
  for i:=0;i<blocks;i++{for _,at:=range points{out=append(out,time.Duration(i)*6000+at)}}
  return out
 }
 var rotations []int64`);
  one('range []time.Duration{795,2395,3995}','range schedule(795,2395,3995)');
  one('offers:=[]time.Duration{805,1205,2405,2805,4005,4405}','offers:=schedule(805,1205,2405,2805,4005,4405)');
  one('type attempt struct {',`type attempt struct {
 RestoreRows int \`json:"restore_budget_rows,omitempty"\`
 RestoreBytes int64 \`json:"restore_budget_bytes,omitempty"\``);
  one('if e!=nil{t.Fatal(e)}\n  backup.Restore=clock()-restoreStart',`
  if e!=nil{
   var budget *journalgen.ResearchRestoreBudget
   if !errors.As(e,&budget){t.Fatal(e)}
   backup.RestoreRows,backup.RestoreBytes=budget.Rows,budget.Bytes
   if _,e=os.Lstat(dest);!errors.Is(e,os.ErrNotExist){t.Fatalf("rejected restore published destination: %v",e)}
   return
  }
  backup.Restore=clock()-restoreStart`);
  one('CAPTURE_GROUP %s','CAPTURE_SOAK %s');
});
