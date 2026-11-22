# Transaction subphases on the audited two-slot fixture

Keep the [named-writer fixture](../goal8-named-writer-v1/PROTOCOL.md),
synthetic workload, 21,600 offers, two journal slots and audits on.
Apply `backend.patch` to a copy of its pinned backend; rebuild the
daemon from the same application source. Run the existing probe-on
arm with a fresh store and Unix socket. No network or production.

Use only static phase labels. Additional backend spans of at least
20 ms share a separate 2,048-line budget; they do not deplete the
original trace budget. No change to sync, transaction order, or receipt
semantics. The collection-lock span covers its mutex acquire only,
not the preceding write permit. The instrumented spans do not partition
every possible cost. Record absent measurements as null, never zero.

Use the same backend clock to compare inner phases to commit parents
of at least 50 ms. Require full interval containment and reject ambiguous
joins. Call one of the new phases dominant only if it spans at least
80% of the parent. Do not sum nested durations. Keep checkpoint overlap
separate and descriptive, as it crosses timestamp sources. Compare
the fresh traced arm with the previous named-writer trace for coverage,
not to estimate overhead or show a baseline improvement. Use the
archived probe-off arm only for recall parity and verifier replay.
Apply `verifier.patch` after the named-writer verifier patch to accept
the separate pinned hashes without relaxing per-arm identity checks:

```sh
p=research/goal8-named-writer-v1
d=research/goal8-two-slot-tx-subphase-v1
node /path/to/patched/verify.mjs --named-writer \
  "$(cat "$p/daemon.sha256"),$(cat "$d/daemon.sha256")" \
  "$p/probe-0.json.gz" "$d/probe-1.json.gz"
node "$d/analyze.mjs" research/goal8-named-writer-repeat-v1/probe-1.json.gz \
  "$d/probe-1.json.gz"
```

Run the focused store tests for named waits and capture receipts, and
backend tests for Flat transactions, rollback, and durability across
reopen. Run the analyzer tests before accepting the interpretation.
