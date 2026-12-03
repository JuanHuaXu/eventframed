# Charged prewarm removes the opening misses, not the aligned warm tail

Eight waves compared lazy pinning with explicit prewarm on the same
hardened published-decision and cut-receipt configuration. Each used 960
prefilled rows and 24 seconds at 40 Captures/s, 100 live Recalls/s, 12
historical reads/s, checkpointing, rotation and background audits. Both
arms were offered the same task plan at -45 ms; the first traffic offer and
all deadlines stayed fixed. The prewarm response was due by -5 ms.

| Seed | Clock | Plan charged ms | Historical p99 ms, lazy / prewarm | Historical misses of 288, lazy / prewarm | Slowest of opening three ms, lazy / prewarm | Relative gate |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 145010683 | Aligned | 27.44 | 49.45 / 38.87 | 53 / 51 | 53.19 / 8.81 | Pass |
| 145010683 | Shifted | 9.83 | 16.05 / 16.00 | 1 / 1 | 15.60 / 3.91 | Fail |
| 52719428 | Shifted | 26.86 | 17.23 / 17.04 | 1 / 1 | 28.12 / 6.01 | Fail |
| 52719428 | Aligned | 26.21 | 52.49 / 31.96 | 51 / 44 | 58.09 / 8.92 | Pass |

All four plans returned ready within 40 ms of the plan offer. Native build
time was 7.44--24.27 ms and measured process-wide CPU was 7.44--29.61 ms.
Each prepared view retained 720 rows and 1,405,471 charged native plus
encoded payload bytes, excluding heap metadata and allocator slack. Lazy
plan responses took 2.60--3.24 ms from offer and did no prewarm. Readiness
work occurred after prefill and before ordinary traffic, not on a busy
preceding workload. See [scope and accounting](BOUNDARY.md).

Seven opening misses under lazy pinning became zero with prewarm. All-offer
historical misses fell from 106 to 97, and both aligned p99 values improved.
The same-shifted-clock p99 reductions were below the predeclared 5% guard;
one shifted Capture p99 also exceeded the adjacent 5% guard. All Captures,
live Recalls and restarts met 100 ms, but no wave met the all-offers 20 ms
historical target. One-second background completions were 430 versus 430;
this did not increase the worker's effective freshness.

All 7,680 acknowledged Captures replayed, returned receipts reopened, and
the 384 native plus 192 extra pinned comparisons matched, including the
fresh-decision and cutoff controls. The separate race test rejected wrong
scope, expired, cancelled and duplicate plans; verified use of prepared
state and a durable cut receipt; and invalidated that view on backfill and
retirement while retaining strictly future-only Capture compatibility.

**Decision:** keep scheduled prewarm as a readiness component, not a
baseline promotion. Test a charged plan during competing traffic and
measure the aligned warm path separately. No release or production change.

See [next tests](NEXT.md). Re-score with `node score.mjs | diff -u summary.json -`
and `node --test schedule.test.mjs`. Replay with `sh run.sh EMPTY_DIR REPO`,
or use `sh run.sh EMPTY_DIR REPO race-control` for the directed control.
