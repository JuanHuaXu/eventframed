# Staggered sealing did not beat the timer

All sixteen ordinary six-second waves met absolute Capture,
Recall, and historical-audit deadlines. Each durable arm
sealed and restored all 24 offered pairs within 1,500 ms.
Every checked corpus prefix and acknowledged pre-offer receipt
was preserved. The 24 diagnostic stages stopped before the
manifest and were cleaned; they count as zero backups.

| Arm | On-time restored | Joint ordinary gate | Offer to terminal time |
| --- | ---: | ---: | ---: |
| Fixed timer | 24/24 | 2/4 | 85.88-98.86 ms |
| Staggered full seal | 24/24 | 1/4 | 112.94-133.08 ms |
| Stop before manifest | 0/24 | Ineligible | 79.23-91.42 ms, includes cleanup |

The fixed timer passed both clustered profiles and neither
steady profile. The staggered policy missed both steady
profiles and one clustered Capture guard. Its steady near-offer
Recall p99 was 14.43-14.76 ms, versus 12.35-18.94 ms with
the fixed timer and 10.56-11.85 ms without a backup. It did not
consistently improve near-offer tails either. The no-publish
control still had steady Capture p99 of 12.20 and 16.25 ms
versus matched no-backup values of 8.64 and 11.31 ms.

| Fixed timer phase, n=24 | Median | p95 |
| --- | ---: | ---: |
| Clone, includes waiting for the fence | 5.44 ms | 21.57 ms |
| Sync corpus | 3.82 ms | 4.86 ms |
| Sync sidecar | 3.91 ms | 4.22 ms |
| Hash corpus | 2.53 ms | 3.42 ms |
| Hash sidecar | 8.24 ms | 12.40 ms |
| Publish manifest and synchronize directories | 7.89 ms | 13.08 ms |

These are separate empirical quantiles, not additive terms.
The checksum and publication steps both matter to maintenance
time. Omitting publication did not remove the steady serving
regression, but the diagnostic also does different cleanup;
it does not identify the remaining cause or show how much
of the tail publication contributes.

The per-offer median sidecar hash rose from 4.03 to 11.29 ms
as median total staged size rose from 2.68 to 15.77 MiB over
the six timer offers. Manifest medians ranged from 6.23 to
9.34 ms without that monotonic trend. This points to a growing
read/hash cost, but size and position in the wave are confounded.

Ordinary and race process-cut tests refused staged but unsealed
pairs and reopened the pair cut after publication on the staggered
path. The race replay reported no data race and restored all
six timer and six staggered pairs. Its no-backup control missed
139 Capture and 473 Recall deadlines; no race-build timing is
treated as release latency.

**Decision:** keep the fixed timer as the lab control, retire
uniform 8 ms gaps as tested, and keep the no-publish arm for
attribution only. The next useful comparison is bounded
read/hash work on the private sidecar versus the existing
streaming hash, with exact checksum and restore parity and
independent measurement of foreground wait. Do not weaken
sync or manifest rules. No runtime baseline or production change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
