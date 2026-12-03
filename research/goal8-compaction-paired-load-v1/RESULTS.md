# Compaction restored availability but did not clear the serving guard

The mixed-load fixture offered 40 Capture/s, 100 Recall/s and 12
audits/s for 24 seconds on two fresh synthetic seeds. Every arm ran
40 rotations, deliberately above the unabated direct-restore part
limit. All backed-up arms used direct installation and copy-on-write
archive parts. The compactor was a separate ready-only worker.

| Ordinary backup arm | Verified restores | Capture p99 | Recall p99 | Audit p99 | Capture / Recall / audit misses |
| --- | ---: | ---: | ---: | ---: | ---: |
| 414197, rotate only | 19/24 | 58.90 ms | 70.22 ms | 13.11 ms | 0 / 0 / 0 |
| 414197, compact | 24/24 | 57.59 ms | 60.28 ms | 11.46 ms | 0 / 0 / 0 |
| 786433, rotate only | 19/24 | 47.84 ms | 79.53 ms | 16.89 ms | 0 / 7 / 0 |
| 786433, compact | 24/24 | 45.14 ms | 52.14 ms | 15.17 ms | 0 / 0 / 0 |

In both rotation-only backup waves, the last five offers were
refused at the part budget before a success seal. Compaction
restored them, and improved Capture and Recall p99 relative to
rotation-only backup. Both compaction backup waves nevertheless
failed the whole-wave 5% relative serving guard against their
own no-backup counterparts. Against those counterparts, Recall
p99 rose from 56.17 to 60.28 ms and 44.41 to 52.14 ms, respectively.
This is a recovery and scoped serving gain, not joint qualification.
Without backup, compaction met the relative guard in one of the two
profiles. The observed overhead is not uniform across arrival seeds.

Ten requested merges published in each ordinary compaction wave
without drops or conflicts. Build time summed to about 636--658 ms
in the two backup waves. Eight retired root names remained in
each backed-up wave before the post-offer drain; after about
1.5 ms of draining neither remained queued. Journal and paired
Store checks verified archive scope, exact durable receipts and
restart equality independently of the latency gates.

## Inventory, not unique APFS extents

After drain the backed-up compactor kept 11 root SQLite files
instead of 41, but total root logical bytes were about 85.2 MiB
instead of 85.5 MiB. Before drain the compactor's root held about
99.5--99.6 MiB. Sealed backup directories held 1,012.7--1,013.6 MiB
of logical file sizes with compaction, versus 631.9--632.6 MiB
without it. Those sets contain 24 and 19 different backup cuts;
the figures are not a same-cuts storage-cost comparison. The
per-file allocated-block sums were nearly identical to the logical
sums here, and do not count unique blocks across APFS clones.
This measures inventory, not physical disk bytes freed.

Graceful Store.Open was 59.63--60.65 ms for the two compacted
backup waves versus 63.86--63.94 ms for rotation only with backup.
This is diagnostic, not a process-death restart comparison.

The six-second clustered race replay reported no race and both
backup arms restored 6/6 pairs. The compacting backup arm missed
50 Capture, 427 Recall and three audit deadlines; rotation-only
backup missed 86, 393 and zero. These instrumented timings do
not qualify release latency, and ten rotations do not reach the
part cap. Scorer fault controls rejected an altered compaction
denominator, reclaim count and offer time.

**Decision:** retain the compactor and independent archive clones
as recovery components. Do not promote the every-four-rotations
schedule or change the serving baseline. Test a high-watermark
worker and earlier rejection of known-doomed backup offers; see
[rescue candidates](NEXT.md). Keep retained-byte policy separate
from live root part reclaim. No production or release change.

Re-score with `node score.mjs | diff -u summary.json -` and run the
scorer controls with `node --test score.test.mjs`. Replay on
Darwin/arm64 and APFS using `sh run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY REPO`.
