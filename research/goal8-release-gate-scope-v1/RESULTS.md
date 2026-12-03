# Release checks exclude overlay-only research fixtures

GitHub Actions run [47114797365](https://github.com/JuanHuaXu/eventframed/actions/runs/47114797365)
tried to build an overlay-only audit fixture and timed out running the
native-witness replay after ten minutes. Earlier run
[47039440341](https://github.com/JuanHuaXu/eventframed/actions/runs/47039440341)
failed on a different incomplete research package. The common cause was
the release Makefile's root-wide Go package pattern, not a missing
dependency or unsupported compiler in the shipped daemon.

On an isolated copy of `d540b718` plus the Makefile change, Go 1.25.7
reproduced the missing `ResearchAuditView` error without an overlay. The
new package list matched all 49 existing non-research packages. The
corrected gate passed Go race tests and vet, adapter type checks and all
31 tests under Node 22.23.5, and both artifact builds. Static Linux amd64
and arm64 cross-builds also produced ELF binaries. The run reused
installed adapter dependencies with the same tracked lockfile; it did not
retest package installation or auditing. The Linux binaries were not run.

Reproduce from a clean candidate checkout with the tracked adapter
dependencies installed as documented in [the release contract](../../docs/release.md):

```sh
# Negative control: this fixture requires the study's overlay.
go test -run '^$' ./research/goal6-handler-audit-trace-v1

# Compare these lists: only research packages should have been removed.
go list ./... | awk '!/\/research(\/|$)/' | sort
go list ./cmd/... ./internal/... ./benchmark/... | sort

make check build
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -o /tmp/eventframed-amd64 ./cmd/eventframed
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -o /tmp/eventframed-arm64 ./cmd/eventframed
```

**Decision:** retain the explicit release scope; do not remove the workflow
or promote a serving baseline. A hosted Ubuntu run of the corrected workflow
is still required. The change does not affect runtime paths or latency.
