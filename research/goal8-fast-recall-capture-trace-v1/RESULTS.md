# Goal 8: Capacity still dominates residual Capture misses

Every arm used late hydration, cutoff pruning and live eight. Only
the two trace arms per build added per-offer Capture and release
probes. All 1,024 expected fresh Capture traces joined; each
traced retirement stream reconciled with the eight old rows and
the exact acknowledged writes. All ordinary runs met both gates
in both waves, with no full checks in the ordinary traced arms.

| Race arm | Timely resumed Capture / 160 | Late ACKs | Busy | Timely valid Recall / 400 |
| --- | ---: | ---: | ---: | ---: |
| Control 1 | 157 | 3 | 0 | 400 |
| Trace 1 | 131 | 26 | 3 | 400 |
| Trace 2 | 133 | 23 | 4 | 400 |
| Control 2 | 129 | 28 | 3 | 400 |

The untraced controls span 129--157 timely Captures; do not
treat the best run alone as the underlying performance or infer
trace overhead from one matched pair. In the traced race cohort,
all 49 late ACKs had previously found the coupled eight-row cap
full. For 30, the writer already had insufficient time at
receipt-ready. For 19, the upper receipt-ready bound was still
inside 100 ms. Seven busy responses had no receipt and never
entered publication: five queue-full, two budget expirations.

| Late-ACK metric | Trace 1 | Trace 2 |
| --- | ---: | ---: |
| First full check to first observed retirement, median | 69.7 ms | 67.6 ms |
| Wake to next occupancy check, median | 29.6 ms | 32.8 ms |
| Accumulated append-owner wait, median | 32.7 ms | 32.5 ms |
| Full publication, median | 21.7 ms | 21.3 ms |
| Largest measured phase was capacity/policy | 24/26 | 21/23 |

These medians are separate cohort summaries, not an additive
decomposition. All 71 resumed waiters that woke and attempted
another capacity check found an open slot; neither budget
expiration saw an intervening marker. Seven late ACKs were
already beyond deadline by the first observed retirement even
under its conservative offer-time lower bound. The later
wake-to-check duration includes scheduling, owner acquisition
and the query; it does not by itself prove owner lock starvation.

Every race first-wave Capture and every Recall in both waves
met its deadline. All ACKs retired and replayed, every accepted
audit finished, the image caps held, and both suites and
inherited crash/parity guards passed without a race report.

**Decision: no baseline change.** The optimized combination can
nearly clear the resumed gate but does not do so reliably.
Prioritize joining the wait interval to the worker's exact
seal/publication/retirement and owner-hold phases in the faster
regime. Test earlier physical release or shorter owner holds
before retuning notification or enlarging queues. Scope any
publication optimization to the subset whose receipts were
ready on time; it cannot remove the preceding admission delay.
