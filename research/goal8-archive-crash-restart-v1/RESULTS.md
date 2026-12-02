# Goal 8: Two-wave archive recovery preserves receipts, but misses the race Recall gate

Both policies used private batch writes and exact pinned cutoff pruning.
The first wave ended with 104 acknowledged receipts and 24 rows in the
three live or frozen slots. The child committed the sixth replacement
route, then was killed before either source was recycled. Every reopen
verified all 104 rows, reached that committed route, and recovered both
slots. The second wave at 40 Capture/s and 100 Recall/s retained all
264 rows through final checked reopen, with exact original receipts.

| Policy | Ordinary exit to first fresh ACK | Race exit to first fresh ACK | Race resumed timely Recall / 400 | Race whole cycle p50 |
| --- | ---: | ---: | ---: | ---: |
| Batch + prepared spare | 57.02--65.82 ms | 114.89--120.22 ms | 312, 313 | 218.23--220.26 ms |
| Batch, no spare | 97.23--99.04 ms | 144.37--146.83 ms | 306, 316 | 208.00--213.41 ms |

The spare-free runs had shorter steady-state maintenance cycles, but
recreating both empty stores synchronously made their first ACK
consistently later in this cut fixture. Neither race policy met 100 ms
exit-to-first-ACK. Exit time begins at child reap; the checked reopen
and new ACK happen in the parent. This is not fresh daemon exec or
gateway restart latency.

All ordinary waves met both serving deadlines, and all race first
waves met 96/96 Capture and 400/400 Recall. All resumed race arms met
160/160 Capture. Resumed race Recall p99 among completed lookups was
242.98--248.95 ms; each arm refused 5 or 6 Recall offers. Those are
included in the denominator, not in the successful-latency p99. This
is a larger history than the one-wave cutoff screen and times the
per-request membership oracle together with the serving path. It
does not isolate the remaining search, lock, or oracle costs.

Every offered audit completed (50 per wave), and resumed race audit
age p95 was 12.68--17.30 ms across arms. Combined peaked at 20 paths
including the prepared spare; spare-free peaked at 19. Both Go suites
passed without a race report. The test qualifies the named
post-commit process-death case, not filesystem power-loss safety.

**Decision: no baseline promotion.** Keep the exact recovery and
steady-state batching. Do not remove the prepared spare from this
restart protocol without replacing its startup benefit. Test
readiness after one reconciled slot while finishing the second
retirement asynchronously, with manifest and visible-route gates
unchanged. Separately take the membership oracle out of the timed
Recall path and measure cold and live file fan-out as history grows;
the second-wave gate remains unmet.
