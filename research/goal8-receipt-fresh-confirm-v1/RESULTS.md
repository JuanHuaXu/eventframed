# Fresh seeds confirm some Recall gains, not a serving baseline

Both generation policies restored all 24 ordinary backup offers
on time, with checked native corpus prefixes and exact acknowledged
receipts. Both met absolute deadlines in every ordinary profile.
The single-sidecar timer restored all 24 too, but one steady
profile missed three audit deadlines and one clustered profile
missed four Capture and sixteen Recall deadlines.

| Fresh profile | No-backup Recall p99 | Final-only off-lock | Both-off-lock |
| --- | ---: | ---: | ---: |
| Steady 807317 | 12.34 ms | 14.84 ms | 13.15 ms |
| Steady 964657 | 12.82 ms | 14.96 ms | 15.19 ms |
| Clustered 807317 | 58.19 ms | 47.53 ms | 43.44 ms |
| Clustered 964657 | 42.20 ms | 44.43 ms | 44.27 ms |

Both-off-lock improved Recall in three of four fresh matches
against final-only, versus four of four on the prior seeds.
Joint gates: both-off-lock 2/4 (both clustered), final-only 1/4,
and single-sidecar timer 0/4. Both steady relative gates
still rejected the candidate.

The successor pause appeared in only two of 2,400 traced
ordinary candidate Recalls: 2.03 ms and 1.59 ms, one per steady
profile, neither in that profile's six slowest requests. This
does not mean the handoff had no contention cost; it means the
explicit off-lock successor wait was not prevalent in this screen.
Generation SQLite Exec p95 was 1.05-1.27 ms in the candidate.
At least one slow request in each steady profile had a much longer
Exec span (15.13 and 21.57 ms, respectively). These are not
isolated fsync measurements.

Clustered candidate Recall queue p95 was 29.80-30.60 ms, but
among each wave's six slowest Recalls it was not uniform:
median queue time was about 0.002 ms, with maxima of 33.32 and
34.22 ms. The same slow-request cohorts had median corpus-fence
waits of 6.75 and 7.31 ms. This argues for separate queue and
fence attribution, not treating the queue as the sole cause or
adding these phase percentiles together.

The clustered race replay reported no data race and restored
6/6 backups in each arm. Its no-backup arm missed 138 Capture
and 486 Recall deadlines; the candidate also missed three audit
deadlines. Those instrumented timings are not release evidence.

**Decision:** retain the durable handoff candidate and the trace,
not a baseline change. Keep the commit tail and corpus fence as
distinct rescue targets. The explicit successor wait is not the
best next lever on this fixture. Measure steady commit spikes and
clustered lock holders separately before widening dispatch or
changing durability. Nothing shipped or deployed.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
