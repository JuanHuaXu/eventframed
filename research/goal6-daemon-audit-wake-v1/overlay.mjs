import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

function edit(path, f) {
  let s = readFileSync(path, 'utf8');
  f((old, next) => {
    assert.equal(s.split(old).length, 2, path + ': ' + old);
    s = s.replace(old, () => next);
  });
  writeFileSync(path, s);
}

if (process.argv[2] === 'prepare') {
  edit(process.argv[3], one => {
    one('"one(\'-eq 6\',\'-eq 4\')"', '"one(\'-eq 6\',\'-eq 6\')"');
    const a = 'cp "$cutoffstudy/cutoff_test.go.txt" internal/service/research_audit_cutoff_test.go';
    one(a, a + `
node "$wakeStudy/overlay.mjs" apply
cp "$wakeStudy/wake.go.txt" internal/service/research_audit_wake.go
cp "$wakeStudy/wake_test.go.txt" internal/service/research_audit_wake_test.go
gofmt -w internal/service/research_audit_wake.go internal/service/research_audit_wake_test.go`);
    one("-run '^TestResearchAuditCutoff$'", "-run '^TestResearchAudit(Cutoff|WakeBudget)$'");
  });
} else {
  assert.equal(process.argv[2], 'apply');
  edit('cmd/eventframed/research_daemon_contract_test.go', one => {
    one('if policy=="fast-cutoff"{cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_CUTOFF=1")}',
      `cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_CUTOFF=1")
 if policy!="fast-depth128"{cmd.Args=append(cmd.Args,"--background-fuzz-queue","8")}
 if policy=="fast-wake8"{cmd.Env=append(cmd.Env,"EF_LAB_AUDIT_WAKE=1")}`);
    one('order:=[]string{"fast-control","fast-cutoff"}\n  if i==1{order[0],order[1]=order[1],order[0]}',
      'order:=[]string{"fast-depth128","fast-depth8","fast-wake8"}\n  if i==1{order[0],order[2]=order[2],order[0]}');
  });
  edit('internal/model/background_fuzz.go', one => one('LabTicks uint64', 'LabTicks uint64\n LabWakeStarts uint64'));
  edit('internal/service/service.go', one => one('defer s.activeRecalls.Add(-1)', 'defer s.researchAuditRecallExited()'));
  edit('internal/service/background_fuzz.go', one => {
    one('labEnqueued time.Time', 'labEnqueued time.Time\n labFromWake bool');
    one('labTicks,labBusyTicks uint64', 'labTicks,labBusyTicks,labWakeStarts uint64\n labIdle chan struct{}');
    one('jobs: make(chan backgroundFuzzJob, policy.QueueCapacity)', 'jobs: make(chan backgroundFuzzJob, policy.QueueCapacity), labIdle:make(chan struct{},1)');
    one('defer queue.wait.Done()', 'defer queue.wait.Done()\n if researchAuditWake{queue.runResearchAuditWake();return}');
    one('queue.running = 1', 'queue.running = 1\n if job.labFromWake{queue.labWakeStarts++}');
    one('LabTicks:queue.labTicks,', 'LabTicks:queue.labTicks, LabWakeStarts:queue.labWakeStarts,');
  });
}
