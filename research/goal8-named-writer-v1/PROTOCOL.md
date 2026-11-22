# Named reader waits and capture receipt boundary

Use the [pinned HNSW two-slot fixture](../goal8-two-slot-user-replay-v2/PROTOCOL.md),
including the original backend. Build once with `runtime.patch`.
Patch the original driver with `driver.patch`. Replay probe off then
probe on, each with fresh stores: 180 active seconds, 21,600 offers,
one SQLite WAL journal, two admission slots and background audits
enabled in both. Use only the original synthetic workload, hash
embedding, and isolated Unix sockets. No provider or production calls.

In the original fixture's source directory, apply `runtime.patch`
and copy `research_named_writer_test.go.txt` to
`internal/store/libravdbstore/research_named_writer_test.go`.
Run with the isolated backend and an isolated build cache:

```sh
EVENTFRAMED_RESEARCH_BURST_PROBE=1 go test -race -v \
  ./internal/store/libravdbstore \
  -run '^TestResearch(NamedWriter|CaptureReceiptPathLatch|CaptureCommitReceiptClasses)$' -count=1
go build -o "$fixture/eventframed" ./cmd/eventframed
```

`replay.sh` sets the pinned environment and the two toggle arms.
For cross-arm recall, recovery and audit validation, apply
`verifier.patch` to the published verifier:

```sh
git show ae1b22ae:research/goal8-journal-arrival-shift-v1/verify.mjs > "$fixture/verify.mjs"
(cd "$fixture" && patch -p1 < "$experiment/verifier.patch")
node "$fixture/verify.mjs" --named-writer "$(cat "$experiment/daemon.sha256")" \
  "$experiment/probe-0.json.gz" "$experiment/probe-1.json.gz"
node --test "$experiment/attribute.test.mjs"
node "$experiment/attribute.mjs" "$experiment/probe-1.json.gz"
```

Attribution counts observed reader waits of at least 10 ms, not
unique delayed requests. Use the daemon's shared monotonic clock
for hold/wait overlaps and Node's existing driver alignment for
checkpoint windows. Graph, snapshot and journal reads take the
outer writer mutex; search takes a distinct event mutex and is not
joined to outer writer holds. Snapshot spans can come from recall
or from background work. A capture marker denotes successful
receipt as seen by Go before the post-receipt hook, not the exact
instant of WAL sync. A writer without a marker stays unsplit.
Thresholding, incomplete asynchronous trace delivery, short holds,
other lock sites and writer preference all leave some wait unmatched.

Use a held post-receipt capture as the positive control: graph,
snapshot, and event readers must block, then the snapshot must
advance and the historical search must exclude the newer event.
The timing pair checks overhead and parity, not an optimization.
A single fixed-order pair cannot bound probe overhead; recall
digest parity does not establish full decoded journal parity.
