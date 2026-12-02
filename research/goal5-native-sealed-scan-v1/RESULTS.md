# One-pass sealed inventory slightly improves stressed startup

Both modes passed intact archive reopen and rejected a corrupt
receipt digest before readiness. Focused scan tests rejected
missing, extra and duplicate records, wrong vectors, altered
raw/canonical metadata, tenant mismatch and cutoff mismatch.
The candidate scanned exactly 96 sealed native records at each
loaded restart. All 12 waves recovered the 104 seeded receipts
and passed journal, cutoff and audit accounting. All resumed
Capture waves met 160/160 deadlines, and both modes kept every
historical Recall timely.

| Build | Schedule | Sealed verify ms, control / scan | First ACK ms, control / scan | Timely Recall (of 800), control / scan | Joint pass |
| --- | ---: | --- | --- | --- | --- |
| Ordinary | 2903 | 6.27 / 6.23 | 33.04 / 32.60 | 800 / 800 | No |
| Ordinary | 2917 | 6.59 / 7.50 | 35.14 / 35.73 | 800 / 800 | Yes |
| Ordinary | 2927 | 7.14 / 6.36 | 36.63 / 35.96 | 800 / 800 | Yes |
| Race | 2903 | 27.00 / 25.26 | 102.76 / 99.73 | 796 / 797 | No |
| Race | 2917 | 26.20 / 25.79 | 100.66 / 102.30 | 797 / 799 | No |
| Race | 2927 | 26.10 / 25.97 | 101.80 / 99.98 | 794 / 796 | No |

The nested sealed phase includes opening archive files, not just
record validation. Race reductions were 0.13-1.74 ms; the scan met
first ACK twice versus zero controls, with margins under 0.3 ms.
It missed in the other pair despite a faster nested phase. No race
wave met all live Recall deadlines. Ordinary schedule 2903 and
race schedule 2903 also exceeded the Capture-p99 allowance; race
2927 exceeded the returned-packet Recall-p99 allowance.

On the pinned unsharded single-file engine, iteration obtains each
emitted ID from the same persisted ID map used by point reads.
The inventory rejects omissions and unknown emitted records.
This does not establish parity for another storage engine or
shard routing strategy. Do not infer stronger corruption coverage
than the tested inventory and the retained reopen checks.

**Decision:** retain exact scan as a startup component, not a
baseline move. Further tuning should distinguish file open from
receipt validation before changing worker count or storage policy.
No checks were deferred, and neither power-loss durability nor
production performance was tested.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`; rescore the archived
logs with `node score.mjs .`. The runner removes its Go cache.
