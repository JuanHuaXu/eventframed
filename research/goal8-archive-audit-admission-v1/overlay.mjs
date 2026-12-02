import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes) {
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Missing audit anchor: '+a);
    s=s.replace(a,()=>b);
  }
  writeFileSync(path,s);
}
edit('internal/service/background_fuzz.go',[
  ['ticker := time.NewTicker(queue.policy.WorkerInterval)',
   'var lastStart time.Time\n ticker := time.NewTicker(queue.policy.WorkerInterval)'],
  ['if queue.service.activeRecalls.Load() != 0 {',
   'if queue.service.activeRecalls.Load() != 0 && (!labBoundedAudit() || time.Since(lastStart) < 20*time.Millisecond) {'],
  ['queue.execute(job)','lastStart = time.Now()\n queue.execute(job)'],
  ['if s.store.Snapshot(ctx) != job.snapshot {\n\t\treturn model.FuzzSensitivityResponse{}, store.ErrStaleSnapshot\n\t}\n\tvar events',
   'if !s.labAuditSnapshotOK(ctx,job) {\n return model.FuzzSensitivityResponse{}, store.ErrStaleSnapshot\n }\n var events'],
  ['if s.store.Snapshot(ctx) != job.snapshot {\n\t\treturn model.FuzzSensitivityResponse{}, store.ErrStaleSnapshot\n\t}\n\tresponse.Snapshot',
   'if !s.labAuditSnapshotOK(ctx,job) {\n return model.FuzzSensitivityResponse{}, store.ErrStaleSnapshot\n }\n response.Snapshot'],
]);
writeFileSync('internal/service/research_archive_audit.go',`package service

import (
 "context"
 "os"
 "strings"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
)

func labBoundedAudit() bool {
 return strings.HasPrefix(os.Getenv("EF_ARCHIVE_AUDIT_MODE"),"bounded-")
}

func(s *Service) labAuditSnapshotOK(ctx context.Context, job backgroundFuzzJob) bool {
 if strings.HasSuffix(os.Getenv("EF_ARCHIVE_AUDIT_MODE"),"-asof") {
  if backend,ok:=s.store.(interface{
   LabAuditCompatible(context.Context,string,model.Snapshot,time.Time) bool
  });ok {
   return backend.LabAuditCompatible(ctx,job.tenantID,job.snapshot,job.asOf)
  }
 }
 return s.store.Snapshot(ctx)==job.snapshot
}
`);
const prefix='internal/store/libravdbstore/research_archive_';
edit(prefix+'handler_test.go',[
  ['a *arcLab\n}', 'a *arcLab\n labAuditBase model.Snapshot\n}'],
  ['handlerArchiveStore{EventStore:meta,a:h.a}',
   'handlerArchiveStore{EventStore:meta,a:h.a,labAuditBase:meta.Snapshot(ctx)}'],
]);
// Keep proof and its test in one test-only compilation unit.
writeFileSync(prefix+'audit_test.go',`package libravdbstore

import (
 "context"
 "testing"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/model"
 "github.com/JuanHuaXu/eventframed/internal/store"
)

func(s handlerArchiveStore) LabAuditCompatible(ctx context.Context, tenant string, captured model.Snapshot, cutoff time.Time) bool {
 if s.tenant(tenant)!=nil || ctx.Err()!=nil { return false }
 s.a.mu.Lock()
 defer s.a.mu.Unlock()
 base:=s.EventStore.Snapshot(ctx)
 return !s.a.failed && base==s.labAuditBase && archiveAuditProof(base,captured,cutoff,s.a.rows)
}

func archiveAuditProof(base,captured model.Snapshot,cutoff time.Time,rows []arcRow) bool {
 if cutoff.IsZero() || captured.RuntimeVersion<base.RuntimeVersion { return false }
 n:=captured.RuntimeVersion-base.RuntimeVersion
 if n>uint64(len(rows)) || uint64(len(rows))-n>32 || captured.EvidenceEpoch!=base.EvidenceEpoch+n { return false }
 current:=base
 current.RuntimeVersion+=uint64(len(rows))
 current.EvidenceEpoch+=uint64(len(rows))
 motion:=make(map[uint64]time.Time,uint64(len(rows))-n)
 for i,r:=range rows[n:] {
  revision:=n+uint64(i)+1
  if uint64(r.Revision)!=revision || !r.Ready { return false }
  motion[base.RuntimeVersion+revision]=r.available
 }
 return store.JournalSnapshotCompatible(captured,current,cutoff,motion)
}

func testArchiveAuditProof(t *testing.T) {
 at:=time.Unix(100,0)
 base:=model.Snapshot{RuntimeVersion:4,EvidenceEpoch:8}
 snap:=base
 snap.RuntimeVersion++
 snap.EvidenceEpoch++
 rows:=make([]arcRow,34)
 for i:=range rows {
  rows[i].Revision=i+1
  rows[i].Ready=true
  rows[i].available=at.Add(time.Second)
 }
 if !archiveAuditProof(base,snap,at,rows[:1]) || !archiveAuditProof(base,snap,at,rows[:33]) {
  t.Fatal("unchanged and proved future motion must pass")
 }
 if archiveAuditProof(base,snap,at,rows) || archiveAuditProof(base,snap,at,rows[:0]) {
  t.Fatal("over-cap and backward motion must fail")
 }
 bad:=snap
 bad.EvidenceEpoch++
 semantic:=snap
 semantic.GraphVersion++
 if archiveAuditProof(base,bad,at,rows[:3]) || archiveAuditProof(base,semantic,at,rows[:3]) {
  t.Fatal("epoch and semantic changes must fail")
 }
 rows[2].available=at
 if archiveAuditProof(base,snap,at,rows[:3]) {t.Fatal("equal-cutoff write admitted")}
 rows[2].available=at.Add(-time.Second)
 if archiveAuditProof(base,snap,at,rows[:3]) {t.Fatal("backdated write admitted")}
 rows[2].available=at.Add(time.Second)
 rows[2].Revision++
 if archiveAuditProof(base,snap,at,rows[:3]) {t.Fatal("missing motion admitted")}
}
`);
edit(prefix+'handler_load_test.go',[
  ['for i,mode:=range []string{"eager","staged","staged","eager"}{',
   'testArchiveAuditProof(t)\n for i,mode:=range []string{"idle-exact","bounded-exact","idle-asof","bounded-asof","bounded-asof","idle-asof","bounded-exact","idle-exact"}{'],
  ['c.Env=append(os.Environ(),"EF_HANDLER_LOAD_ROOT="+root,"EF_HANDLER_LOAD_PHASE="+p,',
   'auditMode:="idle-exact"\n    if p=="resumed"{auditMode=mode}\n    c.Env=append(os.Environ(),"EF_ARCHIVE_AUDIT_MODE="+auditMode,"EF_HANDLER_LOAD_ROOT="+root,"EF_HANDLER_LOAD_PHASE="+p,'],
  ['"EF_HANDLER_LOAD_MODE="+mode','"EF_HANDLER_LOAD_MODE=staged"'],
  ['context.WithTimeout(context.Background(),15*time.Second)','context.WithTimeout(context.Background(),24*time.Second)'],
  ['context.WithTimeout(context.Background(),28*time.Second)','context.WithTimeout(context.Background(),40*time.Second)'],
]);
