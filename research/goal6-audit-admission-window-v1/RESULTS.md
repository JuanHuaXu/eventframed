# Waiting moved audit starts but did not protect foreground tails

The corrected run crossed steady and clustered foreground
arrivals with two audit-overlap shapes and two seeds. At the
same 40 mutation/s and 100 search/s rates, clusters made a
short gap much less likely. Every historical answer matched the
independent ledger at the LSN published when the batch was
actually offered, not at the later worker start. All ordinary
offers met their absolute deadlines, including all 384 audits
at 20 ms. No offer was omitted because the worker waited.

| Ordinary policy | Blocks passing the joint gate | Audit p95 across blocks |
| --- | ---: | ---: |
| Separate, immediate (control) | Reference | 1.87-4.97 ms |
| Owned view, immediate | 5/8 | 1.67-3.58 ms |
| Owned view, fixed 4 ms wait | 7/8 | 6.26-9.56 ms |
| Owned view, bounded quiet wait | 6/8 | 6.07-13.81 ms |

The quiet policy eliminated observed busy starts in the steady
blocks, but 16 clustered offers reached the wait limit and
started with foreground work still active. Busy means visible
in-flight work, not proof of shared engine-lock contention. In
the clustered sparse 70571 block, native read p99 was 11.06 ms
for separate-immediate, 11.94 ms for owned-immediate, 11.73 ms
for fixed wait, and 12.17 ms for quiet wait. Both waits missed
the 5% gate there, despite fewer scans than the separate arm.

Owned, fixed, and quiet all performed exactly two native scans
per audit, versus 12 for separate-immediate. Waiting therefore
changed when the same work ran, not how much native historical
work it performed. The one-second blocks do not identify the
cause of every foreground tail, and with 40 mutation offers
the block p99 is the single largest observation. The race
subset tests correctness under instrumentation, not release
latency. Across both builds, 1,440 mutations and 3,600 searches
met 100 ms, and all 432 audits met 20 ms; the ledger checked
5,184 historical projections.

**Decision:** keep the offer-time publication fence and
foreground-pressure measurements. Retire these particular fixed
and quiet waits as foreground-tail rescues. The next useful
comparison needs a service-level queue and contention witness
that separates runnable delay from storage-lock delay, with
the same absolute deadlines and offer accounting. No serving
baseline or production change.

Verify the archive with `node score.mjs | diff -u summary.json -`.
Rebuild using `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
The runner uses pinned source and a private cache. See AUDIT.md
for the discarded numerical-oracle run.
