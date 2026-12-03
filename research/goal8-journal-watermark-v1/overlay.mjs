import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [mode,file,journal]=process.argv.slice(2);
if(mode==='prepare'){
  edit(file,one=>{
    const a='node "$partload/overlay.mjs" apply internal/handleraudit/handler_test.go';
    one(a,`${a}
cp "$water/early.go.txt" internal/journalgen/research_early_part.go
cp "$water/early_test.go.txt" internal/journalgen/research_early_part_test.go
cp "$water/store.go.txt" "$st/research_watermark.go"
node "$water/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go`);
    one('|ResearchLocalCompactedPair)', '|ResearchLocalCompactedPair|ResearchEarlyPartBudget)');
    one('^PART_LOAD ','^WATER_LOAD ');
    one(' -eq 4',' -eq 5');
  });
}else{
  assert.equal(mode,'apply');
  edit(journal,one=>{
    one('type Journal struct {','type Journal struct {\n earlyPartBudget bool');
    one('if e:=os.Mkdir(bundle,0700);',`
  if j.directSeal&&j.earlyPartBudget&&!directPartsFit(len(j.cat.Frozen),pending!=nil){return 0,ErrEarlyPartBudget}
  if e:=os.Mkdir(bundle,0700);`);
  });
  edit(file,one=>{
    one('"group","group-direct-backup","group-compact","group-compact-backup"',
      '"group-late-backup","group-early-backup","group-fixed-backup","group-high","group-high-backup"');
    one('f.db.ResearchEnableLocalParts()','f.db.ResearchEnableLocalParts()\n if backupMode!="group-late-backup"{f.db.ResearchEnableEarlyPartBudget()}');
    one('var partWork []libravdbstore.ResearchPartWork',`
 const highWater=27
 type workInterval struct{
  libravdbstore.ResearchPartWork
  Begin int64
  End int64
  Frozen int
 }
 var partWork []workInterval
 var partRequests int
 highPolicy:=strings.HasPrefix(backupMode,"group-high")`);
    one('if strings.HasPrefix(backupMode,"group-compact"){','if highPolicy||backupMode=="group-fixed-backup"{');
    one('work,e:=f.db.ResearchPartMaintenance(ctx,request)\n    partWork=append(partWork,work)',`
    began:=clock()
    frozen:=f.db.ResearchFrozenParts()
    if highPolicy&&frozen<highWater{
     partWork=append(partWork,workInterval{libravdbstore.ResearchPartWork{Requested:request,Status:"below-watermark"},began,clock(),frozen})
     continue
    }
    work,e:=f.db.ResearchPartMaintenance(ctx,request)
    partWork=append(partWork,workInterval{work,began,clock(),frozen})`);
    one('if partQ!=nil&&len(rotations)%4==0{',
      'if partQ!=nil&&((highPolicy&&f.db.ResearchFrozenParts()>=highWater)||(!highPolicy&&len(rotations)%4==0)){\n     partRequests++');
    one('type attempt struct {','type attempt struct {\n PartEarly bool `json:"part_early,omitempty"`');
    one('b.Held=int64(held)','b.Held=int64(held)\n     b.PartEarly=errors.Is(err,journalgen.ErrEarlyPartBudget)');
    one('"compaction":partWork,','"compaction":partWork,"compaction_requests":partRequests,');
    one('PART_LOAD %s','WATER_LOAD %s');
  });
}
