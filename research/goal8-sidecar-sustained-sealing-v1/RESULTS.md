# A forced seal rescued progress, but the fixed timer remained stronger

All sixteen ordinary six-second waves passed the absolute 100 ms
serving and 20 ms audit deadlines. Each had 240 Capture, 600 Recall,
and 72 audit offers. Every sealed bundle reopened to the checked
corpus prefix and included all acknowledged pre-offer receipts.

| Policy | On-time verified backups | Steady / clustered joint profiles | Completed backup latency, steady / clustered |
| --- | ---: | --- | --- |
| Fixed 65 ms | 24/24 | 1/2 / 2/2 | 91.07-98.91 ms / 88.59-98.75 ms |
| Quiet-only | 12/24 | 0/2 / 2/2 | none / 85.19-107.25 ms |
| Quiet or force at 280 ms | 24/24 | 0/2 / 2/2 | 299.89-316.66 ms / 87.28-103.07 ms |

In both steady quiet-only waves, three accepted stages
expired and were cleaned; the remaining three offers were refused
because a slot was occupied. The forced policy took its fallback
on all twelve steady offers and none of the clustered offers.
It fixed this progress failure, not the serving tradeoff. Its
steady Capture p99 was 12.05-13.20 ms versus 11.21-11.46 ms
without backup; Recall p99 was 13.47-13.59 ms versus
12.05-12.35 ms. The timer's sole ordinary miss was the Capture
relative guard in steady 669241 (12.63 versus 11.21 ms).

The windows from offer through +400 ms reveal a cost that an
aggregate can hide. Steady Recall p99 in these windows was
12.26-12.35 ms without backup, 14.05-14.19 ms with the fixed
timer, and 15.01-15.44 ms with the forced policy. These
matched quantiles do not isolate which sealing phase contributed.
The largest ordinary stage was 16,589,191 logical bytes (15.82 MiB),
below the 64 MiB post-clone threshold. This is not physical APFS
allocation; the experiment did not exercise oversize clones
under load or a retention policy for already-sealed bundles.

The race build reported no data race and passed the directed
cleanup and process-cut checks. In its clustered replay the
timer and fallback restored 6/6; quiet expired or refused all
six. The no-backup race control itself missed 137 Capture
and 491 Recall deadlines, so none of these instrumented
latencies qualify ordinary serving performance.

**Decision:** use the fixed timer as the sustained-load lab
control. Quiet-only stays useful for short-wave or explicitly
quiescent maintenance, not as a sustained-load policy. Keep
forced sealing as a progress witness, not a latency rescue.
The next discriminator is to separate sync, hash, and manifest
costs in the same repeated-offer benchmark before tuning
offsets again. No shipping, production, or serving-baseline change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
