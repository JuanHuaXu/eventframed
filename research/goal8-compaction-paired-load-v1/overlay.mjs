import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [mode,file,aux]=process.argv.slice(2);
if(mode==='entry'){
  edit(file,one=>one('sh "$scratch/$base/run.sh" "$out" "$repo"',`node "$partload/overlay.mjs" prepare "$scratch/$base/overlay.mjs" "$scratch/$base/run.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"`));
}else if(mode==='prepare'){
  edit(file,one=>{
    const line='node "$direct/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go';
    one(line,`${line}
cp "$compact/compact.go.txt" internal/journalgen/research_compact.go
cp "$compact/compact_test.go.txt" internal/journalgen/research_compact_test.go
cp "$compact/store_test.go.txt" "$st/research_local_compacted_pair_test.go"
node "$compact/overlay.mjs" apply internal/journalgen/journal.go internal/journalgen/research_direct.go internal/journalgen/proof.go
cp "$partload/shape.go.txt" internal/journalgen/research_part_shape.go
cp "$partload/load.go.txt" "$st/research_part_load.go"
node "$partload/overlay.mjs" apply internal/handleraudit/handler_test.go`);
    one('ResearchDirectProcessCuts)$\');',
      'ResearchDirectProcessCuts|ResearchCompactArchiveLease|ResearchCompactWriterProgress|ResearchCompactArchiveIsolation|ResearchCompactProcessCuts|ResearchLocalCompactedPair)$\');');
    one("'^599881$'","'^414197$'");
  });
  edit(aux,one=>one("rg -c '^DIRECT_RESTORE ' \"$out/race.txt\")\" -eq 3",
    "rg -c '^PART_LOAD ' \"$out/race.txt\")\" -eq 4"));
}else{
  assert.equal(mode,'apply');
  edit(file,one=>{
    one('"group","group-map-backup","group-direct-backup"','"group","group-direct-backup","group-compact","group-compact-backup"');
    one('599881,149927','414197,786433');
    one('if seed==149927{slices.Reverse(order)}','if seed==786433{slices.Reverse(order)}');
    one('if seed==149927{start=1}','if seed==786433{start=1}');
    one('if backupMode=="group-direct-backup"{f.db.ResearchEnableDirectSeal()}',
      'f.db.ResearchEnableDirectSeal()\n f.db.ResearchEnableLocalParts()');
    one('if backupMode=="group-direct-backup"{\n  restored,e=f.db.ResearchRestoreDirect',
      'if strings.HasSuffix(backupMode,"-backup"){\n  restored,e=f.db.ResearchRestoreDirect');
    one('range schedule(795,2395,3995)','range schedule(495,995,1495,1995,2495,2995,3495,3995,4495,4995)');
    one('var maint sync.WaitGroup',`var maint sync.WaitGroup
 var partQ chan int
 var partWork []libravdbstore.ResearchPartWork
 var partErr error
 var partDrops int
 if strings.HasPrefix(backupMode,"group-compact"){
  partQ=make(chan int,1)
  maint.Add(1)
  go func(){
   defer maint.Done()
   for request:=range partQ{
    if partErr!=nil{continue}
    work,e:=f.db.ResearchPartMaintenance(ctx,request)
    partWork=append(partWork,work)
    partErr=e
   }
  }()
 }`);
    one('for _,at:=range schedule(495,995,1495,1995,2495,2995,3495,3995,4495,4995){',`
   if partQ!=nil{defer close(partQ)}
   for _,at:=range schedule(495,995,1495,1995,2495,2995,3495,3995,4495,4995){`);
    one('rotations=append(rotations,clock()-start)',`rotations=append(rotations,clock()-start)
    if partQ!=nil&&len(rotations)%4==0{
     select{case partQ<-len(rotations):default:partDrops++}
    }`);
    one('if err:=f.close();err!=nil{t.Fatal(err)}',`
 if partErr!=nil{t.Fatal(partErr)}
 beforeParts,e:=f.db.ResearchPartInventory()
 if e!=nil{t.Fatal(e)}
 drainStart:=clock()
 drained:=0
 if partQ!=nil{
  for i:=0;i<10;i++{
   n,e:=f.db.ResearchReclaimParts()
   if e!=nil{t.Fatal(e)}
   drained+=n
   if n==0{break}
  }
 }
 drainNS:=clock()-drainStart
 afterParts,e:=f.db.ResearchPartInventory()
 if e!=nil{t.Fatal(e)}
 if err:=f.close();err!=nil{t.Fatal(err)}`);
    one('reopen,err:=libravdbstore.Open(f.cfg)',
      'reopenStart:=clock()\n reopen,err:=libravdbstore.Open(f.cfg)\n reopenNS:=clock()-reopenStart');
    one('"capture_receipts":receipts,','"capture_receipts":receipts,"compaction":partWork,"compaction_drops":partDrops,"parts_before_drain":beforeParts,"parts_after_drain":afterParts,"drained":drained,"drain_ns":drainNS,"reopen_ns":reopenNS,');
    one('DIRECT_RESTORE %s','PART_LOAD %s');
  });
}
