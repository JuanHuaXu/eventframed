import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,fn){
  let s=readFileSync(path,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
function after(path,anchor,code){
  edit(path,one=>one(anchor,anchor+'\n'+code));
}
writeFileSync('libc/research_sync_darwin.go',`package libc

import ("sync"; "time")

type ResearchSyncStats struct {
 FsyncCalls int \`json:"fsync_calls"\`
 FullSyncCalls int \`json:"full_sync_calls"\`
 FsyncNS int64 \`json:"fsync_ns"\`
 FullSyncNS int64 \`json:"full_sync_ns"\`
}

var activeSyncTrace sync.Map

func ResearchTrackSync(t *TLS,s *ResearchSyncStats) func(){
 if _,exists:=activeSyncTrace.LoadOrStore(t,s);exists{panic("overlapping SQLite TLS probe")}
 return func(){activeSyncTrace.Delete(t)}
}
func researchObservedSync(t *TLS)*ResearchSyncStats{
 p,_:=activeSyncTrace.Load(t)
 s,_:=p.(*ResearchSyncStats)
 return s
}
func researchMeasureSync(s *ResearchSyncStats,full bool)func(){
 start:=time.Now()
 return func(){
  ns:=time.Since(start).Nanoseconds()
  if full{s.FullSyncCalls++;s.FullSyncNS+=ns}else{s.FsyncCalls++;s.FsyncNS+=ns}
 }
}
`,{flag:'wx'});
writeFileSync('sqlite/research_sync_darwin.go',`package sqlite

import ("context"; "modernc.org/libc")

type ResearchSyncStats = libc.ResearchSyncStats
type researchSyncKey struct{}
func WithResearchSync(ctx context.Context,s *ResearchSyncStats)context.Context{
 return context.WithValue(ctx,researchSyncKey{},s)
}
`,{flag:'wx'});
after('sqlite/conn.go','func (c *conn) ExecContext(ctx context.Context, query string, args []driver.NamedValue) (dr driver.Result, err error) {',
      ' if p,_:=ctx.Value(researchSyncKey{}).(*libc.ResearchSyncStats);p!=nil{defer libc.ResearchTrackSync(c.tls,p)()}');
after('libc/libc_darwin.go','func Xfsync(t *TLS, fd int32) int32 {',
      ' if p:=researchObservedSync(t);p!=nil&&!noFsync{defer researchMeasureSync(p,false)()}');
after('libc/libc_darwin_arm64.go','func Xfcntl64(t *TLS, fd, cmd int32, args uintptr) (r int32) {',
      ' if cmd==fcntl.F_FULLFSYNC{if p:=researchObservedSync(t);p!=nil{defer researchMeasureSync(p,true)()}}');
const [journal,trace,store,handler,test]=process.argv.slice(2);
edit(journal,one=>{
  one('"bytes"','"bytes"\n "context"');
  one('_ "modernc.org/sqlite"','"modernc.org/sqlite"');
  one('type ReceiptWork struct{','type ReceiptWork struct{\n Sync sqlite.ResearchSyncStats');
  one('_,err:=j.db.Exec("INSERT INTO receipts VALUES (?,?)",id,payload)',`
 ctx:=context.Background()
 if work!=nil{ctx=sqlite.WithResearchSync(ctx,&work.Sync)}
 _,err:=j.db.ExecContext(ctx,"INSERT INTO receipts VALUES (?,?)",id,payload)`);
});
edit(trace,one=>{
  one('import "context"','import ("context"; "modernc.org/sqlite")');
  one('type ResearchFGSpan struct {','type ResearchFGSpan struct {\n Sync *sqlite.ResearchSyncStats `json:"sync,omitempty"`');
  one('type ResearchFGTrace struct {',`func (z *ResearchFGSpan) withSync(ctx context.Context) context.Context{
 if z==nil{return ctx}
 z.Sync=&sqlite.ResearchSyncStats{}
 return sqlite.WithResearchSync(ctx,z.Sync)
}
type ResearchFGTrace struct {`);
});
edit(store,one=>{
  one('z.JournalCommitNS=w.CommitNS','z.JournalCommitNS=w.CommitNS\n   if w.CommitNS>0{z.Sync=&w.Sync}');
  one('s.splitJournal.ExecContext(ctx,"INSERT INTO journal','s.splitJournal.ExecContext(z.withSync(ctx),"INSERT INTO journal');
});
edit(handler,one=>{
  one('807317,964657','256019,852089');
  one('seed==964657','seed==852089');
  one('RECEIPT_FRESH %s','RECEIPT_SYNC %s');
  one('"none","timer","gen-final","gen-initial"','"none","timer","gen-only","gen-initial"');
  one('generation:=backupMode=="gen-final"||backupMode=="gen-initial"','generation:=backupMode=="gen-only"||backupMode=="gen-initial"');
  one('f.db.ResearchRotateAuthority(backupMode=="gen-initial",true)','f.db.ResearchRotateAuthority(true,true)');
  one('if backupMode=="timer"||generation{','if backupMode=="timer"||backupMode=="gen-initial"{');
});
edit(test,one=>{
  one('trace.Journals[1].JournalCommitNS<=0{',`trace.Journals[1].JournalCommitNS<=0||
  trace.Journals[0].Sync!=nil||trace.Journals[1].Sync==nil||
  trace.Journals[1].Sync.FsyncCalls+trace.Journals[1].Sync.FullSyncCalls==0{`);
});
