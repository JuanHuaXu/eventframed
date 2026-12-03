# Grouping improves sustained serving; the restore budget still fails

The corrected run used 24-second waves of alternating steady and
clustered arrivals, with 960 Capture, 2,400 Recall and 288 audit offers
per wave. Backup arms also offered 24 paired backups and ran the same
12 generation rotations as the no-backup arms. The interrupted run
with the undersized audit probe is preserved separately; see
[harness errata](HARNESS-ERRATA.md).

| Ordinary backup arm | Capture transactions | Capture p99 | Recall p99 | Audit p99 | Sealed / timely seal and verified restore |
| --- | ---: | ---: | ---: | ---: | ---: |
| 599881, cap one | 960 | 57.24 ms | 63.45 ms | 9.99 ms | 24 / 20 |
| 599881, cap four | 720 | 46.32 ms | 48.27 ms | 8.88 ms | 24 / 20 |
| 149927, cap one | 960 | 50.29 ms | 53.81 ms | 8.82 ms | 24 / 20 |
| 149927, cap four | 720 | 39.30 ms | 41.28 ms | 3.42 ms | 24 / 20 |

Across the two backed-up waves, grouping reduced transaction count
by 25% and measured total Capture hold through publication by
14--15%. All eight ordinary waves' Capture, Recall and audit offers
made their absolute deadlines. Both grouped waves also passed the
whole-wave 5% p99 guards against cap one with backup and against
their own no-backup comparator. A per-phase diagnostic still found
one slight steady Recall regression against cap four without
backup (15.95 versus 15.16 ms). Neither passed the complete gate:
the last four sealed pairs in **every** ordinary backup wave were
rejected on restore. The first rejected offer was at 20.405 s. The
decoder crossed the 64 MiB payload ceiling at its 1,942nd row in
all four arms, below the 2,048 row cap. The rejected restore did
not publish a destination. The first 20 offers in each wave sealed
within the offer deadline and later passed offline restoration against
their exact corpus prefix and pre-offer acknowledged receipts. The
seal deadline is not a time-to-restore measurement.

## Reaped exit to fresh durable Capture

| Ordinary pair | Cap-one Open / first ACK | Cap-four Open / first ACK |
| --- | ---: | ---: |
| 0 | 14.79 / 19.52 ms | 13.22 / 20.48 ms |
| 1 | 15.59 / 20.57 ms | 12.92 / 19.19 ms |
| 2 | 15.81 / 22.47 ms | 12.99 / 18.70 ms |

The cap-four candidate passed the 100 ms and 5% relative restart
screen in all three pairs. The first was close to the relative limit
(4.90% slower). Each trial verified 256 pre-exit Captures and
16 complete journal entries after three rotations, and exact retry
of those Captures plus the fresh acknowledgment. This is a warm-host
storage-recovery comparison, not an estimate of full daemon or
OpenClaw readiness, cold boot, or power-loss recovery.

The corrected six-second clustered race replay ran all four
arms and reported no race. Both backup arms verified 6/6 pairs.
With backup, cap four missed 76 Capture and 417 Recall deadlines,
versus 136 and 497 with cap one. Both missed serving gates; these
instrumented timings do not qualify release latency. The scorer
rejected injected offer retiming, a spurious budget rejection and
a missing recovered journal receipt.

**Decision:** keep cap four as the clustered lab comparator and
retain the positive sustained serving and restart results. Do not
promote the combined backup policy or change the shipping baseline.
Advance [bounded verified-generation restore](RESTORE-LEAD.md) as the
next recovery rescue; do not just raise the materialization cap.

Run `node score.mjs | diff -u summary.json -` and
`node --test score.test.mjs` from this directory. Replay on Darwin/arm64
and APFS using `sh run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY REPO`.
