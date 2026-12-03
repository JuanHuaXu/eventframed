# The durable handoff adds work; an absent queue head costs more

All 32 waves passed cutoff, charge, terminal-state, snapshot version,
and exact duplicate replay checks. Inherited handoff process cuts,
trust and disposition tests passed in both builds. The load experiment
used the same eight-offer dispatcher for all arms, not the previous
individual-offer queue.

| Ordinary path | Applied within 20 ms (of 384 offers) | Eventually applied | Applied-audit p95 range | Timely Capture / Recall |
| --- | ---: | ---: | ---: | ---: |
| Volatile handoff | 344 | 384 | 20.852-23.004 ms | 160/160, 400/400 |
| Durable, source present | 336 | 384 | 20.459-22.799 ms | 160/160, 400/400 |
| Durable, lost seal | 322 | 384 | 24.612-28.747 ms | 160/160, 400/400 |
| Durable, missing head | 216 | 368 | 76.799-79.565 ms | 160/160, 400/400 |

The normal durable arm met the paired +3 ms foreground p95 guard in
all four ordinary rounds but never met the 96/96 audit gate. The
ordinary per-burst p95s pooled over 48 normal durable bursts were
3.760 ms for envelope storage and 0.846 ms for sealing. The arms
overlap with other foreground activity; these spans are not additive
causes of the terminal p95 comparison.

In the lost-seal control, receipt-first recovery reconciled exactly
128 applied outcomes per build without a second application. In
ordinary affected bursts, aggregate receipt-read p95 was 4.403 ms
and seal p95 was 2.902 ms. This is injected recovery without a process
restart; previous process kills establish a separate boundary.

Missing source expired 16 charged heads in each build. In the ordinary
affected bursts, actual deferred-wait p95 was 57.891 ms. Younger work
applied in order; the lease wait counts against its freshness targets.
No race arm met the 20 ms audit target. The race lost-seal arm refused
one eight-offer burst; the other race arms refused none. No race arm
met the foreground deadline gate. All counts above retain refused and
expired offers in the denominator.

**Decision:** retain the durable handoff, replay accounting and
measured costs as component evidence. No serving baseline move.
The missing-source wall time dominates this stress case. Before
tuning leases or allowing any overtaking, compare fresh source-delay
scenarios and quantify the tradeoff between recovered evidence and
late younger work while preserving shared posterior ordering.
No production or provider use.

Platform: Apple M4, Go 1.27.4 darwin/arm64, GOMAXPROCS=4.
Run `bash run.sh FRESH_OUTPUT_DIR /path/to/eventframed`, then
`node score.mjs FRESH_OUTPUT_DIR`. Archived logs rescore from gzip.
