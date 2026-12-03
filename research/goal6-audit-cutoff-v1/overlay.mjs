import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

function edit(path, f) {
  let text = readFileSync(path, 'utf8');
  f((old, next) => {
    assert.equal(text.split(old).length, 2, path + ': ' + old);
    text = text.replace(old, () => next);
  });
  writeFileSync(path, text);
}

if (process.argv[2] === 'prepare') {
  edit(process.argv[3], one => {
    one("one('-eq 6','-eq 8')", "one('-eq 6','-eq 4')");
    one('node "$recallstudy/overlay.mjs" apply`', `node "$recallstudy/overlay.mjs" apply
node "$cutoffstudy/overlay.mjs" apply
cp "$cutoffstudy/cutoff_test.go.txt" internal/service/research_audit_cutoff_test.go
gofmt -w internal/journalgen "$st" internal/service/research_audit_cutoff_test.go internal/service/background_fuzz.go
GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4 go mod edit -replace=github.com/xDarkicex/libravdb=./libra -replace=modernc.org/sqlite=./sqlite -replace=modernc.org/libc=./libc
GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4 go test -mod=readonly -race -count=1 -v -run '^TestResearchAuditCutoff$' ./internal/service > "$out/controls.txt"
`+'`');
  });
} else {
  assert.equal(process.argv[2], 'apply');
  edit('cmd/eventframed/research_daemon_contract_test.go', one => {
    one('if reopen{cmd.Env=append', 'if policy=="fast-cutoff"{cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_CUTOFF=1")}\n if reopen{cmd.Env=append');
    one('order:=[]string{"off","trace","fast","fast-trace"}\n  if i==1{order[0],order[3]=order[3],order[0];order[1],order[2]=order[2],order[1]}',
      'order:=[]string{"fast-control","fast-cutoff"}\n  if i==1{order[0],order[1]=order[1],order[0]}');
    one(`if z.CadenceMS==50{
  time.Sleep(7*time.Second)
  confirmLate(t,p,"stable-idle-audit-example")
  time.Sleep(500*time.Millisecond)
  if c,e:=wire(p.client,"/v1/invariants:fuzz-queue",nil,&z.AfterIdle);e!=nil||c!=200{t.Fatal("missing idle audit status")}
 }
 `, '');
  });
  edit('internal/service/background_fuzz.go', one => {
    one('"context"', '"context"\n "os"');
    const gate = 's.store.Snapshot(ctx) != job.snapshot';
    one('if '+gate+' {\n\t\treturn model.FuzzSensitivityResponse{}, store.ErrStaleSnapshot\n\t}\n\tevents', 'if !s.researchAuditSnapshotOK(ctx,job) {\n return model.FuzzSensitivityResponse{},store.ErrStaleSnapshot\n }\n events');
    one('if '+gate+' {\n\t\treturn model.FuzzSensitivityResponse{}, store.ErrStaleSnapshot\n\t}\n\tresponse.Snapshot', 'if !s.researchAuditSnapshotOK(ctx,job) {\n return model.FuzzSensitivityResponse{},store.ErrStaleSnapshot\n }\n response.Snapshot');
    const anchor = 'func (s *Service) BackgroundFuzzStatus()';
    one(anchor, `var researchAuditCutoff = os.Getenv("EF_LAB_AUDIT_CUTOFF")=="1"

func (s *Service) researchAuditSnapshotOK(ctx context.Context, job backgroundFuzzJob) bool {
 if researchAuditCutoff {
  if witness,ok:=s.store.(interface{ResearchAuditCutoffCompatible(model.Snapshot,time.Time) bool});ok{
   return witness.ResearchAuditCutoffCompatible(job.snapshot,job.asOf)
  }
 }
 return s.store.Snapshot(ctx)==job.snapshot
}

`+anchor);
  });
  for (const [backend, mutex] of [['memorystore','mu'],['libravdbstore','writeMu']]) {
    edit('internal/store/'+backend+'/store.go', one => {
      const a = 'func (s *Store) Snapshot(';
      one(a, `// ResearchAuditCutoffCompatible recognizes only monotone, fully witnessed
// inserts strictly after the saved cutoff. Missing history fails closed.
func (s *Store) ResearchAuditCutoffCompatible(base model.Snapshot, cutoff time.Time) bool {
 s.${mutex}.RLock()
 defer s.${mutex}.RUnlock()
 now:=s.snapshot
 if now==base{return true}
 if cutoff.IsZero()||now.RuntimeVersion<=base.RuntimeVersion||now.EvidenceEpoch<base.EvidenceEpoch{return false}
 gap:=now.RuntimeVersion-base.RuntimeVersion
 return gap<=uint64(len(s.ingestMotion))&&now.EvidenceEpoch-base.EvidenceEpoch==gap&&
  store.JournalSnapshotCompatible(base,now,cutoff,s.ingestMotion)
}

`+a);
    });
  }
}
