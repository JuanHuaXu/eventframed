# Async overlay: less rebuild work, serving and parity still fail

The original lab port (`7726e12ecaa70176a6adaf9a602f3dead0e4a5f1e78954a8449ab943c66252c6`)
stopped during synthetic fixture creation, before measurement. When
the merge queue was full, index prepare rejected the capture with zero
receipt LSN and the caller required reopen. No timing trace exists
for that arm. The capacity fallback preserves both bounds: at the
64-ID overlay limit it can commit without reserving a queued merge;
further growth still requires the existing synchronous compaction.
Three race-test repetitions passed, including queue saturation and
cancellation before the extra entry could become visible.

| Audits-on arm | Prior subphase trace | Async + capacity fallback |
| --- | ---: | ---: |
| Recall p99 | 102.18 ms | 54.83 ms |
| Capture / delete p99 | 38.02 / 41.30 ms | 26.91 / 32.93 ms |
| Late successful responses | 182 | 113 |
| Rejected or timed-out offers | 10 | 80 |
| Worst successful response | 917.78 ms | 1,497.15 ms |
| Process CPU over load | 406.12 s | 91.50 s |
| Observed index rebuild spans at least 20 ms | 476 | 0 |
| Successful audits within one second / accepted | 2,710 / 2,713 | 5,027 / 5,027 |
| Audit drops before acceptance | 20 | 861 |

Each run offered 21,600 requests. All 80 unsuccessful candidate
offers occurred in the 60/s cohort (53 timeouts, 27 harness
outstanding-limit rejects). The candidate's 60/s recall p99 was
560.46 ms, versus 68.75 ms at 120/s and 21.46 ms at 180/s.
The pooled p99 does not describe that cohort. The candidate
trace retained 24 WAL-sync spans at or above 20 ms. Missing
rebuild spans show less measured work in the old rebuild path,
not zero background construction cost. The arms are sequential,
and changed nomination/deduplication counts make the audit loads
different. This is not a counterbalanced speedup estimate.

The archived parity arm shared 17,200 completed recalls with the
candidate. There were 37 differences, including 21 gained hits
and 16 lost hits. No observed leak, no restart-probe difference,
and retired-ID retry still returned HTTP 410. Those checks do not
prove parity or arbitrary crash recovery. The observed footprint
still exceeded 64 MiB. No baseline change.

**Keep** the capacity fallback and the reduction in measured
transaction rebuilding as component evidence. **Do not promote**
the overlay as wired here: serving, recall parity, audit capacity,
and footprint remain open.

[Protocol](PROTOCOL.md) | [Verification](verified.json) |
[Trace](probe-1.json.gz) | [Race tests](index-tests.txt)
