import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';

function edit(file, fn) {
  let s = readFileSync(file, 'utf8');
  fn((a, b) => {
    assert.equal(s.split(a).length, 2, a);
    s = s.replace(a, () => b);
  });
  writeFileSync(file, s);
}

const [mode, file, journal, compact, bridge, plan, out] = process.argv.slice(2);
if (mode === 'prepare') {
  edit(file, one => {
    const apply = 'node "$water/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go';
    one(apply, `${apply}
cp "$selection/controls.go.txt" internal/journalgen/research_merge_window_test.go
node "$selection/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go internal/journalgen/research_compact.go "$st/research_watermark.go" "$selection_plan" internal/journalgen/research_merge_window.go`);
    one('|ResearchEarlyPartBudget)', '|ResearchEarlyPartBudget|ResearchMergeWindow|ResearchMergeWindowCuts)');
    one("one(' -eq 4',' -eq 5');", "one(' -eq 4',' -eq 2');");
  });
} else {
  assert.equal(mode, 'apply');
  const source = readFileSync(plan, 'utf8');
  assert.ok(source.startsWith('package watermarktail\n'));
  writeFileSync(out, source.replace('package watermarktail\n', 'package journalgen\n'), {flag: 'wx'});
  edit(journal, one => one('type Journal struct {', `type Journal struct {
 researchSmallWindow bool
 researchMergedParts map[string]bool`));
  edit(bridge, one => one('package libravdbstore', `package libravdbstore

func (s *Store) ResearchEnableSmallWindow(){s.gen.ResearchEnableSmallWindow()}`));
  edit(compact, one => {
    one('type ResearchCompactStats struct {', `type ResearchCompactStats struct {
 Small bool
 PlanFirst int
 Start int
 WindowBytes []int64
 InputBytes int64
 PriorOutputs int`);
    one('func (j *Journal) ResearchLocalArchivedParts(){j.localFrozen=true}',
      `func (j *Journal) ResearchLocalArchivedParts(){j.localFrozen=true}
// Called once before starting this disposable fixture.
func (j *Journal) ResearchEnableSmallWindow(){j.researchSmallWindow=true}`);
    one('start:=len(j.cat.Frozen)-n', `partsN:=len(j.cat.Frozen)
 start:=partsN-n
 s.Small=j.researchSmallWindow
 s.PlanFirst=max(0,partsN-compactScanParts)
 for _,p:=range j.cat.Frozen[s.PlanFirst:]{s.WindowBytes=append(s.WindowBytes,p.Bytes)}
 if s.Small{
  choice,ok:=smallestWindow(partsN,n,func(i int)int64{return j.cat.Frozen[i].Bytes})
  if !ok{j.mu.Unlock();return s,ErrDirectBudget}
  start=choice
 }
 s.Start=start`);
    one('j.cat.Frozen[start:]...)', 'j.cat.Frozen[start:start+n]...)');
    one('var bytes int64', `var bytes int64
 for _,p:=range parts{if j.researchMergedParts[p.Name]{s.PriorOutputs++}}`);
    one('bytes+=p.Bytes\n }', 'bytes+=p.Bytes\n }\n s.InputBytes=bytes');
    one('if e==nil{j.retired=append(j.retired,parts...)}', `if j.researchMergedParts==nil{j.researchMergedParts=make(map[string]bool)}
 for _,p:=range parts{delete(j.researchMergedParts,p.Name)}
 j.researchMergedParts[merged.Name]=true
 if e==nil{j.retired=append(j.retired,parts...)}`);
  });
  edit(file, one => {
    one('"group-late-backup","group-early-backup","group-fixed-backup","group-high","group-high-backup"',
      'mergeWindowOrder(os.Getenv("EF_CAPTURE_SOAK_RACE")=="1")...PLACEHOLDER');
    one('[]string{mergeWindowOrder(os.Getenv("EF_CAPTURE_SOAK_RACE")=="1")...PLACEHOLDER}',
      'mergeWindowOrder(os.Getenv("EF_CAPTURE_SOAK_RACE")=="1")');
    one('func TestHandlerAuditTrace(t *testing.T) {', `func mergeWindowOrder(race bool)[]string{
 if race{return []string{"group-high-backup","group-high-small-backup"}}
 return []string{"group-high-small","group-high","group-fixed-backup","group-high-backup","group-high-small-backup"}
}

func TestHandlerAuditTrace(t *testing.T) {`);
    one('if arrival=="mixed"{blocks=4}', 'blocks=4');
    one('f.db.ResearchEnableLocalParts()', `f.db.ResearchEnableLocalParts()
 if strings.HasPrefix(backupMode,"group-high-small"){f.db.ResearchEnableSmallWindow()}`);
  });
}
