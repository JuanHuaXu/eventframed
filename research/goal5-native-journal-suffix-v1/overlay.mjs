import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
const dir='internal/store/libravdbstore/research_archive_';
edit('internal/scopedprobe/probe.go',[
 ['func Count(ctx context.Context, name string) {',
  'func AddCount(ctx context.Context,name string,n int){\n if p,_:=ctx.Value(key{}).(map[string]int64);p!=nil{p[name]+=int64(n)}\n}\n\nfunc Count(ctx context.Context, name string) {'],
]);
edit(dir+'handler_test.go',[
 [' "time"',' "time"\n "testing"'],
 [' motion:=make(map[uint64]time.Time,len(s.a.rows))\n for _,r:=range s.a.rows{motion[base.RuntimeVersion+uint64(r.Revision)]=r.available}\n compatible:=store.JournalSnapshotCompatible(j.Snapshot,s.snap(ctx,len(s.a.rows)),j.AsOf,motion)',
  ' compatible,scanned:=archiveJournalMotion(j.Snapshot,s.snap(ctx,len(s.a.rows)),j.AsOf,base.RuntimeVersion,s.a.rows,labArchiveJournalSuffix)'],
 [' motionTime()',' motionTime()\n scopedprobe.Count(ctx,"journalMotionCalls")\n scopedprobe.AddCount(ctx,"journalMotionRows",scanned)'],
]);
const h=dir+'handler_test.go';
writeFileSync(h,readFileSync(h,'utf8')+String.raw`
var labArchiveJournalSuffix=os.Getenv("EF_ARCHIVE_JOURNAL_SUFFIX")=="1"

// Receipt revisions are dense and ordered at reopen and append, under the
// archive mutex. The pinned revision is a prefix length relative to base.
func archiveJournalMotion(captured,current model.Snapshot,asOf time.Time,base uint64,rows []arcRow,suffix bool)(bool,int){
 if suffix {
  if current.RuntimeVersion==^uint64(0)||current.RuntimeVersion<base||
   current.RuntimeVersion-base!=uint64(len(rows))||captured.RuntimeVersion<base||
   captured.RuntimeVersion>current.RuntimeVersion{return false,0}
  start:=int(captured.RuntimeVersion-base)
  var motion map[uint64]time.Time
  if start<len(rows){motion=make(map[uint64]time.Time,len(rows)-start)}
  for i,r:=range rows[start:]{
   if r.Revision!=start+i+1{return false,i+1}
   motion[base+uint64(r.Revision)]=r.available
  }
  return store.JournalSnapshotCompatible(captured,current,asOf,motion),len(rows)-start
 }
 motion:=make(map[uint64]time.Time,len(rows))
 for _,r:=range rows{motion[base+uint64(r.Revision)]=r.available}
 return store.JournalSnapshotCompatible(captured,current,asOf,motion),len(rows)
}

func testArchiveJournalSuffix(t *testing.T){
 at:=time.Unix(100,0)
 const base=19
 for n:=0;n<=32;n++{
  rows:=make([]arcRow,n)
  for i:=range rows{rows[i].Revision=i+1;rows[i].available=at.Add(time.Duration(1+i%3)*time.Second)}
  current:=model.Snapshot{RuntimeVersion:base+uint64(n),GraphVersion:3}
  for offset:=-1;offset<=n+1;offset++{
   for _,cut:=range []time.Time{time.Time{},at,at.Add(time.Second),at.Add(2*time.Second),at.Add(9*time.Second)}{
    for _,graph:=range []uint64{3,4}{
     captured:=model.Snapshot{RuntimeVersion:uint64(base+offset),GraphVersion:graph}
     full,_:=archiveJournalMotion(captured,current,cut,base,rows,false)
     fast,scanned:=archiveJournalMotion(captured,current,cut,base,rows,true)
     if full!=fast{t.Fatalf("parity n=%d offset=%d cutoff=%v graph=%d",n,offset,cut,graph)}
     if offset>=0&&offset<=n&&scanned!=n-offset{t.Fatal("prefix was scanned")}
    }
   }
  }
 }
 rows:=make([]arcRow,2)
 rows[0].Revision,rows[1].Revision=1,1
 rows[0].available,rows[1].available=at.Add(time.Second),at.Add(time.Second)
 captured,current:=model.Snapshot{RuntimeVersion:base+1},model.Snapshot{RuntimeVersion:base+2}
 if ok,_:=archiveJournalMotion(captured,current,at,base,rows,true);ok{t.Fatal("missing changed revision accepted")}
 rows[1].Revision=2
 if ok,_:=archiveJournalMotion(captured,current,at.Add(time.Second),base,rows,true);ok{t.Fatal("cutoff equality accepted")}
 if ok,_:=archiveJournalMotion(captured,model.Snapshot{RuntimeVersion:^uint64(0)},at,^uint64(0)-2,rows,true);ok{t.Fatal("overflow boundary accepted")}
}
`);
const A='"exactfull-50"',B='"exactsuffix-50"';
edit(dir+'handler_load_test.go',[
 ['[]string{"exact3-50","exact4-50","exact6-50","exact4-50","exact6-50","exact3-50","exact6-50","exact3-50","exact4-50"}',
  '[]string{'+[A,B,B,A,A,B,B,A].join(',')+'}'],
 ['"2683","2699","2711"}[i/3]','"2741","2753","2777","2791"}[i/2]'],
 ['recallWidth:="3"','recallWidth:="3";journalSuffix:="0"'],
 ['recallWidth=strings.TrimPrefix(policy,"exact")','recallWidth="4";if policy=="exactsuffix"{journalSuffix="1"}'],
 ['"EF_ARCHIVE_RECALL_WIDTH="+recallWidth,','"EF_ARCHIVE_RECALL_WIDTH="+recallWidth,"EF_ARCHIVE_JOURNAL_SUFFIX="+journalSuffix,'],
 ['RecallWidth int','RecallWidth int\n JournalSuffix bool'],
 ['r.PeakPaths=h.a.peakPaths','r.PeakPaths=h.a.peakPaths\n r.JournalSuffix=labArchiveJournalSuffix'],
 ['testArchiveAuditHydration(t)','testArchiveAuditHydration(t)\n testArchiveJournalSuffix(t)'],
]);
