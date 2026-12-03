# Joint try-lock reduced fence hold and starved clustered backups

All sixteen ordinary waves met the absolute 100 ms serving and
20 ms historical-audit deadlines. Exact native snapshot and
receipt verification passed for every sealed archive.

| Backup arm | On-time restored | Successful outer hold max | Relative serving | Joint gate |
| --- | ---: | ---: | ---: | ---: |
| Single-sidecar timer | 24/24 | 1.58 ms | 2/4 | 2/4 |
| Generation proof, blocking | 24/24 | 8.27 ms | 1/4 | 1/4 |
| Generation proof, bounded try-lock | 12/24 | 0.55 ms | 2/4 | 0/4 |

The longest blocking outer hold (8.27 ms) included 7.83 ms
of journal mutex wait and only 0.44 ms in the journal critical
section. The native clone within that section took 0.17 ms.
Eight blocking backups waited at least 1 ms on the journal.
This attributes those measured fence spans, not all serving tails.

The retry arm restored all steady offers but none of the
clustered offers. The failed clustered offers expired before
creating a stage. Across the ordinary retry arm, 709 probes
missed the outer fence versus 18 that reached an occupied
journal mutex. The observed return for expired offers was
25.04-28.40 ms from offer, including scheduling wakeup latency.
The cutoff is checked at admission, not a hard real-time
completion guarantee. The shorter
successful holds describe only the steady admission cohort,
not faster clusters.

The held-journal directed test showed that a failed inner
probe released the Store fence and that expiry did not
leave a fence held. The proof-boundary and validated restore
controls also passed. The p99 ratios use this screen's matched
no-backup control; short overlapping windows do not establish
a production tail distribution.

The clustered race replay reported no data race. Blocking proof
and single-sidecar timer each restored 6/6; the retry arm restored
3/6. The instrumented no-backup control missed 138 Capture and
479 Recall deadlines, so these timings do not qualify serving.

**Decision:** keep the phase trace and the no-inner-block
mechanism, retire polling both locks as the complete admission
policy. Retain blocking proof and single-sidecar timed controls.
Next test a bounded, fair way to acquire the outer fence;
do not merely extend the polling deadline or permit abandoned
waiters to take future captures. No serving, release, or
production baseline change.

Rescore the archive with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
