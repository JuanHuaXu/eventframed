# Quiet admission rescued bounded backup in the short handler screen

All sixteen ordinary waves met the absolute 100 ms serving and 20 ms
historical-audit deadlines. All twelve offered backups sealed within
1,500 ms of the offer and restored the checked corpus prefix and
acknowledged receipts. There were no retries, skipped offers, or
foreground admission changes.

| Seal start policy | Ordinary joint gate | Offer to seal completion, steady | Offer to seal completion, clustered |
| --- | ---: | ---: | ---: |
| Immediate | 0/4 | 29.32-36.97 ms | 41.78-51.78 ms |
| Fixed 65 ms timer | 2/4 | 91.03-93.98 ms | 86.58-88.94 ms |
| Observed quiet | 4/4 | 1,235.92-1,236.02 ms | 89.88-94.05 ms |

Quiet sealing ran with no outstanding job observed at admission
and no new foreground offers during any of its four seal spans.
The two clustered seals fit in gaps in the schedule. The two steady
seals only started after the foreground stream drained, keeping
their one backup slot busy for about 1.24 seconds. The timer
matched or beat quiet's completion times, passed both clustered
profiles, and was not uniformly worse on serving quantiles.
The quiet result is a measured tradeoff: better joint protection
in these four profiles, not dominance or a forecasting advantage.

The directed ordinary and race controls exercised capacity,
expiry of an unsealed stage, and process cuts after corpus clone,
both clones, private sync/hash, and publication. Only the
post-publication case reopened. In the clustered race replay all
three backups still sealed on time and restored; quiet finished
at 1,420.74 ms. Recall misses at 100 ms were 114/200 without backup,
92 immediate, 87 timer, and 85 quiet. The race replay did not
meet serving deadlines and does not estimate ordinary latency.
These are process cuts, not host crash or power-loss tests.

**Baseline decision:** carry the quiet policy forward as the
short-wave APFS backup comparator. Retain immediate and fixed
timing controls. Do not make it a default for sustained serving:
steady quiet only qualified because the wave had an end. The
next gate must hold steady traffic beyond the admission limit,
offer repeated backups, charge slot refusals and staging bytes,
and test a bounded fallback when quiet fails to arrive. Neither
the four-worker DELETE/FULL serving comparator nor production
changed.

Rescore with `node score.mjs | diff -u summary.json -`. Replay
on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
