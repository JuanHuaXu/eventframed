import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';

function edit(file, fn) {
  let s = readFileSync(file,'utf8');
  fn((a,b) => {
    assert.equal(s.split(a).length, 2, a);
    s = s.replace(a, () => b);
  });
  writeFileSync(file,s);
}

const [mode,file,journal,compact] = process.argv.slice(2);
if (mode === 'prepare') {
  edit(file, one => {
    const a = 'internal/journalgen/research_merge_window.go`);';
    one(a, `internal/journalgen/research_merge_window.go
cp "$profile/trace.go.txt" internal/journalgen/research_seal_trace.go
node "$profile/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go internal/journalgen/research_compact.go` + '`);');
  });
} else {
  assert.equal(mode,'apply');
  edit(file, one => {
    one('if race{return []string{"group-high-backup","group-high-small-backup"}}',
      'if race{return []string{"group-fixed-backup","group-fixed-traced-backup"}}');
    one('return []string{"group-high-small","group-high","group-fixed-backup","group-high-backup","group-high-small-backup"}',
      'return []string{"group-fixed-backup","group-high-small-traced-backup","group-high-small-backup","group-fixed-traced-backup"}');
    one('blocks=4', 'if arrival=="mixed"{blocks=4}');
    one('if highPolicy||backupMode=="group-fixed-backup"{','if highPolicy||strings.HasPrefix(backupMode,"group-fixed"){');
    one('type attempt struct {','type attempt struct {\n SealTrace *journalgen.ResearchSealTrace `json:"seal_trace,omitempty"`');
    const a = 'f.db.ResearchGenerationPairFences(budget,admission,';
    one(a, 'f.db.ResearchGenerationPairFences(sealCtx,admission,');
    const b = 'b.Fences,err=f.db.ResearchGenerationPairFences';
    one(b, `sealCtx:=budget
   if strings.Contains(backupMode,"-traced-"){
    b.SealTrace=&journalgen.ResearchSealTrace{}
    sealCtx=journalgen.WithResearchSealTrace(budget,b.SealTrace)
   }
   ${b}`);
  });
  edit(journal, one => {
    const begin = 'if before!=nil{if err=before();err!=nil{return}}';
    one(begin,`${begin}
 trace:=researchSeal(ctx)
 began:=trace.clock()
 defer trace.finish(began,&m)`);
    const peer = 'if err=syncFile(path);err!=nil{return}\n  p,e:=component(path)';
    one(peer,`begin:=trace.clock()
  err=syncFile(path)
  trace.add(sealPeerSync,begin)
  if err!=nil{return}
  begin=trace.clock()
  p,e:=component(path)
  trace.add(sealPeerHash,begin)`);
    one('p:=filepath.Join(bundle,"active.sqlite")\n\tif err=syncFile(p);err!=nil{return}\n\tm.Active,err=component(p)',
      `p:=filepath.Join(bundle,"active.sqlite")
 phaseStart:=trace.clock()
 err=syncFile(p)
 trace.add(sealActiveSync,phaseStart)
 if err!=nil{return}
 phaseStart=trace.clock()
 m.Active,err=component(p)
 trace.add(sealActiveHash,phaseStart)`);
    one('if j.directSeal{if err=checkDirectSeal(ctx,j.root,name,m);err!=nil{return}}', `if j.directSeal{
  phaseStart=trace.clock()
  err=checkDirectSeal(ctx,j.root,name,m)
  trace.add(sealShape,phaseStart)
  if err!=nil{return}
 }`);
    one('if err=publish(bundle,archiveSeal,m,false);err!=nil{return}\n\tif err=syncFile(j.root);err!=nil{return}', `phaseStart=trace.clock()
 err=publish(bundle,archiveSeal,m,false)
 trace.add(sealPublish,phaseStart)
 if err!=nil{return}
 phaseStart=trace.clock()
 err=syncFile(j.root)
 trace.add(sealRootSync,phaseStart)
 if err!=nil{return}`);
  });
  edit(compact, one => {
    one('parts []Part)error{\n dest,e:=os.Open(bundle)', 'parts []Part)error{\n trace:=researchSeal(ctx)\n dest,e:=os.Open(bundle)');
    one('in,e:=os.OpenFile(from,', 'began:=trace.clock()\n  in,e:=os.OpenFile(from,');
    one('if e!=nil{return e}\n  if e=syncFile(filepath.Join(bundle,p.Name));e!=nil{return e}', `trace.add(sealFrozenClone,began)
  if e!=nil{return e}
  began=trace.clock()
  e=syncFile(filepath.Join(bundle,p.Name))
  trace.add(sealFrozenSync,began)
  if e!=nil{return e}`);
    one('return syncFile(bundle)', `began:=trace.clock()
 e=syncFile(bundle)
 trace.add(sealFrozenDir,began)
 return e`);
  });
}
