# Verified generations restored all late backups

The candidate retained the captured receipt files as immutable
generations, created an empty writable successor, and verified the
paired corpus before atomic installation. The bounded map arm was
unchanged. All arms used cap-four Capture, 40 Capture/s, 100 Recall/s
and 12 audits/s for the same two 24-second mixed-cadence workloads
that exposed the failure. They are not untouched confirmation.

| Ordinary backup arm | Capture p99 | Recall p99 | Audit p99 | Timely seals with verified restore |
| --- | ---: | ---: | ---: | ---: |
| 599881, bounded map | 46.40 ms | 47.95 ms | 14.36 ms | 20/24 |
| 599881, direct | 47.25 ms | 48.36 ms | 4.91 ms | 24/24 |
| 149927, bounded map | 40.41 ms | 42.45 ms | 6.88 ms | 20/24 |
| 149927, direct | 39.18 ms | 41.57 ms | 2.13 ms | 24/24 |

All six ordinary arms met all absolute serving and audit deadlines.
Direct passed the joint gate in both seeds, including the 5% p99
guards against the map and no-backup controls. The map arm again
sealed all offers but rejected four per seed under its restoration
budget. The direct arms installed up to 2,240 receipts and checked
each restored corpus prefix and its pre-offer acknowledgments.
The seal deadline measures offer to seal, not time to restore.

## Restore cost on the 20 offers per seed both paths restored

| Seed | Map median / max restore | Direct median / max restore | Median Go allocation, map / direct |
| --- | ---: | ---: | ---: |
| 599881 | 244.17 / 535.31 ms | 147.75 / 311.09 ms | 287.07 / 18.14 MiB |
| 149927 | 236.06 / 528.87 ms | 155.36 / 310.56 ms | 287.05 / 17.81 MiB |

The largest direct restore times including late offers were 374.56
and 356.89 ms. Timings include verified copying, validation and
reopen. Go allocation is cumulative during that operation, not
peak heap or process RSS. The offline exact receipt comparison
runs after timing. Pre-seal admission work is charged to the serving
and backup measurements, not to the restore medians.

An oversized payload was refused before a success seal could appear.
The directed checks also rejected wrong-owner, duplicate, tampered and
canceled restores and refused destination replacement. In process-cut
tests, the destination was absent before installation and reopened with
the exact pair after installation. These are not power-loss tests.
The clustered race replay reported no race and both backup arms
restored 6/6 pairs. Direct had 50 Capture and 413 Recall deadline
misses, versus 79 and 421 for the map arm. Neither qualified
release timing under instrumentation. The scorer rejected
fabricated restore success and missing allocation evidence.

**Decision:** advance verified generation installation as the lab
recovery comparator under the tested budgets. Do not change shipping
defaults. Next qualify longer generations with retention/compaction,
peak RSS, untouched fixtures and cross-host restore. Keep the map
failure as a control; do not remove its guard to obtain a pass.

The first preparation stopped before measurement on a multiline
source anchor. The completed run's final shell check still looked
for the old label; all three actual race waves were independently
verified and the check corrected. Neither harness fix changed a
measured wave. Read
[audit limits](AUDIT.md), rescore with
`node score.mjs | diff -u summary.json -`, or replay on Darwin/arm64
and APFS with `sh run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY REPO`.
