# Goal 8: Frozen generation adoption leaves the successor writable

The prototype adopted a frozen native file as retained history without
copying its rows or changing its receipt routes. That freed a logical
append-generation slot and enabled a precreated spare; it did not free
the archived file's bytes. With four fixed generations and a two-archive
limit, both builds completed three handoffs and two adoptions, served 32
exact receipts, and refused the thirty-third Capture at capacity.

The test parked adoption after checking the frozen file but before the
manifest commit. A successor Capture finished while the commit was
blocked. The old pinned view still read an existing row, excluded the new
revision, and remained usable across adoption. Close refused while that
view was pinned. All 32 events and vectors were verified before and after
clean reopen, including exact duplicate receipts and cutoffs one
nanosecond before availability.

| Observed elapsed time | Ordinary | Race-instrumented |
| --- | ---: | ---: |
| Successor Capture while worker was parked | 6.94 ms | 8.98 ms |
| Second adoption, proof through commit | 0.54 ms | 5.18 ms |
| Checked reopen, four generations and 32 rows | 10.90 ms | 27.61 ms |

These are single directed measurements without a matched serving control,
not throughput, p99, or restart bounds. The pause proves an ordering
property, not a service-time estimate for a normally running worker.

Three SIGKILL cuts passed in each build. Before the adoption commit,
the frozen lane remained frozen and the spare remained unavailable. After
commit, the archive and next spare appeared together. Each reopened
root preserved history and reached 17 exact receipts through the next
handoff. An invalid frozen digest did not change roles, release another
slot, or allow a successful reopen. Both Go suites passed without race
reports. Process death does not qualify power-loss behavior.

**Decision: retain the adoption mechanism, no baseline change.** It
removes the need to copy a full lane before it becomes history, but this
finite prototype still accumulates archived files. Next test bounded
archive consolidation with generation-specific pins and exact receipt
redirection. Only recycle a source after both durable replacement and
reader release. Compare that complete cycle under the full mixed
Capture/Recall workload with audits and matched restart controls.
