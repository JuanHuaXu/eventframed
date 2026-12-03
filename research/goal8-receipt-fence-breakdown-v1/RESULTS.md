# Receipt statement setup is small; Capture owns the measured fence tail

This replay uses the previous two synthetic seeds again, with extra
instrumentation and the same load, durability and recovery gates.
It is not an untouched confirmation or a matched probe-overhead test.

## Receipt writes

Only one of 9,600 ordinary receipt Exec spans crossed 10 ms.
It was 10.776 ms in the clustered generation-backup wave on seed
852089: 10.735 ms was inside SQLite step, of which 0.275 ms was
inside measured flush calls. Only 0.021 ms was statement preparation.
The corresponding Recall finished in 43.51 ms from its offer.
In the steady generation-backup wave on seed 256019, its 7.38 ms
and 7.19 ms writes spent 7.13 ms and 6.96 ms, respectively, in step
outside traced flush calls. The other steady generation-backup
seed's longest write spent 3.62 ms of its 7.14 ms in flushes.
Preparation took at most 1.38% of any of the slowest 96 ordinary
writes pooled across the 16 waves. This rules out preparation as
the measured bottleneck, not as a possible small average saving.
The step remainder can include other filesystem operations, SQLite
work or time descheduled. The earlier 15--22 ms steady spikes did
not recur.

## Corpus fence

The table sums overlap across each wave's six slowest Recall
requests. Several requests can wait during the same lock hold,
so summed overlaps are not device busy times.

| Clustered arm and seed | Capture hold (inside transaction) | Generation backup hold | Receipt-reader-only | Uncovered |
| --- | ---: | ---: | ---: | ---: |
| Rotation only, 256019 | 58.70 ms (46.82 ms) | n/a | 10.13 ms | 2.52 ms |
| Rotation with backup, 256019 | 40.24 ms (37.36 ms) | 0 ms | 7.01 ms | 0.21 ms |
| Rotation only, 852089 | 46.17 ms (39.09 ms) | n/a | 8.70 ms | 0.14 ms |
| Rotation with backup, 852089 | 39.08 ms (34.03 ms) | 0 ms | 22.85 ms | 0.11 ms |

No measured generation-backup ownership overlapped a Recall fence
wait in either clustered generation-backup wave, even when scored
over all requests, not just the slow six. This says nothing about
backup I/O after release or a queued backup ahead of a reader.
Receipt readers are compatible with each other; that row measures
overlap, not a finding that a reader blocked another reader.
Capture transaction ownership is direct overlap with an exclusive
holder, not identification of a particular native transaction subphase.

## Gates and decision

All offered pairs in both ordinary backup arms restored exactly
and on time. The generation arm passed the joint gate in both
clustered profiles and neither steady profile (2/4). The
single-sidecar timer passed both clustered and one steady profile
(3/4). Rotation without backup met both absolute and relative
serving gates in 4/4 profiles, versus 2/4 in the previous trace of
the same fixtures. In one clustered no-backup control, three
historical audits missed the absolute deadline. Neither observation
is evidence that instrumentation or backup improves serving.

Both race backup arms restored 6/6 pairs, and the directed tests
and clustered replay reported no race. Generation backup missed
142/240 Capture and 518/600 Recall deadlines; no backup missed
135/240 and 476/600. These race timings are not release evidence.

Keep the instrumentation and compare attempts to shorten or
amortize the Capture transaction hold while preserving atomic event
and runtime-state publication, ordered visibility and durable
acknowledgment. Use the existing native-commit phase probe before
choosing which work to change. Do not prioritize statement caching
or another generation-backup fence adjustment from these traces.
No baseline, production configuration or durability rule changed.

Re-score with `node score.mjs | diff -u summary.json -` and verify
interval arithmetic with `node --test intervals.test.mjs`.
Replay on Darwin/arm64 and APFS using `sh run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY REPO`.
