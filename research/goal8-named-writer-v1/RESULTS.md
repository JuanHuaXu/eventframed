# Named outer-lock waits mostly precede capture receipt

The race-enabled directed test held one capture after its successful
receipt. Graph, snapshot and event-search readers waited about 92 ms
and resumed after release. The snapshot advanced and the historical
search still excluded the later event. Three analyzer tests passed,
including the directed trace check and a wrong-mutex negative control.

Both natural replay arms ran the same 21,600-offer HNSW schedule
with two journal slots and background audits enabled.

| Measure | Probe off | Probe on |
| --- | ---: | ---: |
| Recall p99 | 40.42 ms | 31.33 ms |
| Capture p99 | 31.50 ms | 31.79 ms |
| Delete p99 | 30.11 ms | 29.24 ms |
| Successful responses over 100 ms | 89 | 9 |
| Of those, overlapping primary checkpoint | 9 | 9 |
| Worst successful response | 735.95 ms | 221.43 ms |
| Refused by harness outstanding limit | 20 | 0 |
| Accepted audits completed within 100 ms | 2,429 / 2,713 | 2,441 / 2,723 |
| Accepted audits completed within 500 ms | 2,712 / 2,713 | 2,723 / 2,723 |
| Sampled peak total files | 187.03 MiB | 157.31 MiB |

All accepted audits completed within one second; none failed,
went stale, or remained pending. The off arm had 11 capacity drops
before audit acceptance; the on arm had none. The 17,264 common
recall digests and hit flags matched. Full-offer recall parity
did not pass because the off arm refused 16 recalls. Both arms
matched their restart probes and refused the retired-ID retry.
Neither arm passed the strict serving or sampled storage screen.

| Off-checkpoint read site, waits at least 10 ms | Count | Total wait | Before capture receipt | After capture receipt | Delete overlap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Graph | 180 | 3,303.80 ms | 1,176.66 ms | 0.27 ms | 2,114.99 ms |
| Snapshot | 207 | 3,017.98 ms | 1,352.99 ms | 0.27 ms | 1,660.93 ms |
| Journal | 80 | 1,311.73 ms | 655.50 ms | 0.14 ms | 651.17 ms |

Every one of these 467 waits intersected a named hold; matched
duration was about 99.7% of measured wait. These are sums over
concurrent readers, not elapsed experiment time. The probe reported
zero trace drops, but its 10 ms threshold and asynchronous reporting
do not establish complete coverage. Search was measured separately:
nine checkpoint-overlapping event-lock waits reached 176.72 ms.

The severe off-checkpoint burst occurred only with the probe off.
This pair cannot bound overhead or explain that burst. The evidence
does distinguish the ordinary natural wait population from the
directed post-receipt hold. Test earlier writer isolation or
amortization at unchanged durability first in this fixture, with
backend commit phase timing and exact journal parity. Do not treat
all pre-receipt time as sync, or extrapolate to routed Flat.

**Baseline decision:** No change. Keep the directed control and the
named diagnostic. The first probe-on invocation stopped at the
original driver assertion before launching a daemon; the archived
patch permits probing only in the one-file, direct-write mode.

[Protocol](PROTOCOL.md) | [Verification](verified.json) | [Attribution](attribution.json)
