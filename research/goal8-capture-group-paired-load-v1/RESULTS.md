# Ready-only Capture grouping improved clustered serving

The candidate reused the ready-only queue, adding exact native commit
receipts to publish grouped rows and their final snapshot together.
The cap-one control uses the same queue, receipt path, four Capture
callers and four Recall workers. The fixture offered 40 Capture/s,
100 Recall/s and 12 historical audits/s. These were in-process
six-second waves with two synthetic seeds, not sustained OpenClaw load.

| Ordinary clustered wave | Native Capture transactions | Summed Capture hold to publication | Capture p99 | Recall p99 |
| --- | ---: | ---: | ---: | ---: |
| 108761, no backup, cap one | 240 | 2,074 ms | 38.30 ms | 42.45 ms |
| 108761, no backup, cap four | 122 | 1,428 ms | 27.57 ms | 31.36 ms |
| 108761, backup, cap one | 240 | 2,047 ms | 36.92 ms | 41.31 ms |
| 108761, backup, cap four | 120 | 1,419 ms | 27.95 ms | 32.15 ms |
| 699281, no backup, cap one | 240 | 2,085 ms | 33.81 ms | 41.64 ms |
| 699281, no backup, cap four | 120 | 1,471 ms | 30.21 ms | 33.64 ms |
| 699281, backup, cap one | 240 | 2,001 ms | 34.92 ms | 41.27 ms |
| 699281, backup, cap four | 120 | 1,366 ms | 29.09 ms | 32.22 ms |

With backup enabled, both cap-four clustered waves committed 180
of 240 rows in groups of three and 60 as singletons. The maximum
individual observed hold was longer (19.15--20.48 ms versus
14.25--14.83 ms), while total hold fell about 31--32%.
Clustered audit p99 was 1.22--4.00 ms with cap four and backup,
versus 0.57--1.18 ms with cap one; all audit offers met 20 ms.
No steady group formed: every Capture was committed as a singleton.

All 16 ordinary waves met the absolute offered-request deadlines.
Both backup arms restored 24/24 pairs on time with exact corpus
prefixes and receipts. Grouping passed the cap-one 5% p99
guard in all eight matched ordinary comparisons. Against its own
no-backup counterpart, the group-backup arm passed 3/4 joint
profiles: both clustered and one steady. The other steady Recall
p99 was 12.52 ms versus 11.36 ms, a 10.24% increase despite zero
missed deadlines. No batching occurred in that wave, so this does
not isolate a causal batching penalty. The cap-one backup arm passed
4/4 joint profiles at its own, generally slower clustered baseline.

The directed lifecycle, duplicate/conflict, cancellation and
drain checks passed in both builds. An actual process kill after
staging but before commit exposed none of the four rows. After the
durable receipt but before publication it exposed all four rows
across two tenants, with both versions advanced by four and exact
duplicate retry. These tests were not power-loss tests. The
clustered race replay reported no race and restored 6/6 pairs in
both backup arms. Grouping reduced misses versus cap one with
backup (Capture 81 versus 139, Recall 450 versus 504), but both
failed the race-instrumented deadlines. Those timings do not
qualify release latency. The scorer rejected injected future
audit receipts, duplicate publication and a broken version increment.

**Decision:** Use cap four as the strongest measured **clustered
research comparator** for this fixture; retain cap one as the general
control. Do not change the serving default. A sustained, fresh load
replay and timed restart comparison are still needed. Verify larger
and mixed-cadence corpora, overload admission and ambiguous commit
behavior before treating the lab candidate as production-ready.

The first two launch attempts stopped before any timed wave, on a
runner transformation assertion and a missing handler import. The
corrected replay preserved the frozen seeds, workload, caps and gates.

Re-score with `node score.mjs | diff -u summary.json -`; verify
trace-negative controls with `node --test score.test.mjs`.
Replay on Darwin/arm64 and APFS with `sh run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY REPO`.
