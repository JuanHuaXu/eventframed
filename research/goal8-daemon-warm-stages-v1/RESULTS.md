# No single warm Recall stage cleared the attribution gate

Eight 24-second waves compared historical timing off/on on the hardened
published-decision and cut-receipt path after a charged prewarm. Each
wave offered 960 Captures, 2,400 live Recalls, and 288 historical reads.
Both configurations used the same 950 ms foreground lead, and all eight
prewarms were ready by the charged deadline.

| Seed | Clock | Historical p99 ms, off / on | Misses of 288, off / on | Audits within one second, off / on | Probe comparable? |
| --- | --- | ---: | ---: | ---: | --- |
| 45104701 | Aligned | 24.64 / 25.01 | 16 / 13 | 99 / 99 | Yes |
| 45104701 | Shifted | 14.29 / 14.90 | 0 / 0 | 123 / 121 | Yes |
| 128100714 | Aligned | 35.02 / 20.21 | 9 / 3 | 100 / 99 | No: historical p99 differed by more than 5% |
| 128100714 | Shifted | 12.94 / 28.10 | 0 / 3 | 119 / 118 | No: historical misses and foreground regression |

All 1,152 traced historical offers met the warm-path checks. Admission
pauses occurred in 208 offers but in only three of the 48 slowest warm
offers (12 per traced wave). Journal lookup was the largest span in seven
of the 12 slowest requests in one aligned trace; that pair failed the
timing comparability check. In the two comparable pairs no named stage
was largest in more than three of 12. The unassigned remainder was
largest in 18 of 48 across all four traces. None of these wall-time
partitions identifies the independent causal effect of removing a stage.

Every Capture, live Recall, and restart met 100 ms. All 7,680 Captures
replayed exactly, returned journal receipts reopened, and 384 native
and 192 additional pinned oracle comparisons matched. These are synthetic
daemon checks, not evidence of production performance or downstream utility.

**Decision:** preserve the probe and the negative attribution result.
Do not change the serving comparator or remove the admission pause on
this evidence. See [next experiment](NEXT.md).

Re-score with `node score.mjs | diff -u summary.json -`, check the scorer
with `node --test schedule.test.mjs`, and replay with
`sh run.sh EMPTY_DIR REPO`.
