import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const f=process.argv[2];
let s=readFileSync(f,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('"context"','"context"\n "errors"\n "os"');
one('else if journal=="wal"{cfg.LabJournalMode="create-wal"}','else if journal=="wal"{cfg.LabJournalMode="create-wal"}else if journal=="safe"{cfg.LabJournalMode="safe-create"}');
const a=s.indexOf('func TestHandlerAuditTrace(t *testing.T) {');
const b=s.indexOf('func wave(',a);
assert.ok(a>0&&b>a);
s=s.slice(0,a)+`func TestHandlerAuditTrace(t *testing.T) {
 for _,arrival:=range []string{"steady","burst"}{
  for _,seed:=range []int{108127,498331}{
   order:=[]string{"none","fenced","optimistic"}
   if seed==498331{slices.Reverse(order)}
   for _,backup:=range order{
    t.Run(fmt.Sprintf("%s/%d/%s",arrival,seed,backup),func(t *testing.T){wave(t,arrival,seed,backup)})
   }
  }
 }
}

`+s.slice(b);
one('func wave(t *testing.T, arrival string, seed int,journal string) {',`func wave(t *testing.T, arrival string, seed int,backupMode string) {
 const journal="safe"`);
one('make([]observation, 40)','make([]observation, 80)');
one('make([]observation, 100)','make([]observation, 200)');
one('make([]observation, 12)','make([]observation, 24)');
one('type observation struct {','type observation struct {\n version uint64');
one('r.id = id','r.id = id\n r.version=res.Snapshot.RuntimeVersion');
one('if journal=="delete"{f.cfg.LabJournalMode="open"}else if journal=="wal"{f.cfg.LabJournalMode="open-wal"}',
 'if journal=="safe"{f.cfg.LabJournalMode="safe-open"}else if journal=="delete"{f.cfg.LabJournalMode="open"}else if journal=="wal"{f.cfg.LabJournalMode="open-wal"}');
one('\tproducers.Wait()',`
 type bk struct {
  Began int64 \`json:"began"\`
  Done int64 \`json:"done"\`
  Status string \`json:"status"\`
  JournalRows int \`json:"journal_rows"\`
  Snapshot uint64 \`json:"snapshot"\`
 }
 var backup bk
 var backupErr error
 bundle:=filepath.Join(filepath.Dir(f.cfg.Path),"timed-bundle")
 var maint sync.WaitGroup
 if backupMode!="none"{
  maint.Add(1)
  go func(){
   defer maint.Done()
   time.Sleep(time.Until(origin.Add(805*time.Millisecond)))
   backup.Began=clock()
   if backupMode=="fenced"{backupErr=f.db.ResearchBackupPair(ctx,bundle)}
   if backupMode=="optimistic"{backupErr=f.db.ResearchBackupPairOptimistic(ctx,bundle)}
   backup.Done=clock()
  }()
 }
 producers.Wait()`);
one('workers.Wait()',`workers.Wait()
 maint.Wait()
 backup.Status="not-offered"
 if backupMode!="none"{
  backup.Status="sealed"
  if errors.Is(backupErr,libravdbstore.ErrResearchPairChanged){
   backup.Status="stale"
   if _,err:=os.Lstat(filepath.Join(bundle,"paired-manifest.json"));!errors.Is(err,os.ErrNotExist){t.Fatal("stale pair has a manifest")}
  }else if backupErr!=nil{t.Fatal(backupErr)}
 }`);
one('buf, e := json.Marshal(map[string]any{"journal":journal,"width":width,"durable":durable,',`
 if backup.Status=="sealed"{
  restored,e:=libravdbstore.ResearchRestorePair(bundle,filepath.Join(filepath.Dir(f.cfg.Path),"restored"),f.cfg)
  if e!=nil{t.Fatal(e)}
  defer restored.Close()
  lim:=restored.Snapshot(ctx).RuntimeVersion
  backup.Snapshot=lim
  items,e:=restored.ListAllEvents(ctx)
  if e!=nil{t.Fatal(e)}
  want:=map[string]bool{}
  for i,tenant:=range tenants{for _,id:=range f.initial[i]{want[tenant+"/"+id]=true}}
  for i,c:=range caps{if c.Status==200&&c.version<=lim{want[tenants[i%2]+"/"+c.id]=true}}
  if len(items)!=len(want){t.Fatalf("archived corpus count mismatch: %d vs %d",len(items),len(want))}
  for _,item:=range items{
   key:=item.TenantID+"/"+item.ID
   if !want[key]{t.Fatal("archive exposed wrong corpus event")}
   delete(want,key)
  }
  rows,e:=restored.ResearchArchivedJournals(ctx)
  if e!=nil{t.Fatal(e)}
  backup.JournalRows=len(rows)
  seen:=map[string]bool{}
  for _,j:=range rows{
   full,e:=reopen.GetBayesianJournal(ctx,j.TenantID,j.ID)
   if e!=nil||!reflect.DeepEqual(full,j)||j.Snapshot.RuntimeVersion>lim{t.Fatalf("archived receipt mismatch: %v",e)}
   seen[j.TenantID+"/"+j.ID]=true
  }
  for i,r:=range recs{
   if r.Status==200&&r.Done<=backup.Began&&!seen[tenants[i%2]+"/"+r.journalID]{t.Fatal("archive lost pre-offer acknowledgment")}
  }
 }
 buf, e := json.Marshal(map[string]any{"maintenance":backupMode,"backup":backup,"width":width,"durable":durable,`);
one('SIDECAR_RECALL %s','LOADED_PAIR %s');
writeFileSync(f,s);
