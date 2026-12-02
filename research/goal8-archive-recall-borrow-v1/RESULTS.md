# Borrowing reduces live queue wait but does not preserve historical isolation

**No baseline move.** Borrowing passed one of two ordinary paired
screens, neither race screen, and was vetoed by the ordinary
alternate mix. It recovered live work versus strict reservation
under race stress but did not preserve that policy's historical
isolation. Keep the measured tradeoff, not the dispatch policy.

## Resumed 75/25 workload

| Build / policy | Timely historical / 300 | Timely live / 100 | Timely Capture / 160 | Live queue p95 (ms) | Live execution p95 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- |
| Ordinary shared | 300, 265 | 100, 86 | 160, 143 | 0.04, 208.49 | 60.53, 99.50 | 229, 193 |
| Ordinary strict | 300, 300 | 92, 98 | 160, 160 | 74.18, 46.71 | 67.66, 67.81 | 215, 207 |
| Ordinary borrow | 300, 300 | 97, 96 | 160, 160 | 4.03, 4.02 | 68.42, 87.61 | 219, 206 |
| Race shared | 46, 17 | 7, 2 | 160, 160 | 370.38, 386.84 | 302.50, 328.48 | 74, 63 |
| Race strict | 300, 300 | 1, 1 | 160, 160 | 800.67, 739.76 | 358.40, 349.70 | 96, 98 |
| Race borrow | 152, 150 | 6, 2 | 160, 158 | 376.38, 476.38 | 288.31, 342.06 | 61, 74 |

All on-time counts use original offers; the wait and execution
percentiles condition on admitted requests and include conflicts.
Execution here is worker start through handler response decoding,
not provider or network time. Borrow reduced original-offer live
refusals from 67/71 to 39/47 versus strict in the race pairs, but
historical refusals rose from zero to 42/34. It dispatched 28 and 24
live jobs on historical workers. The experiment does not separate
time borrowed jobs spend retrying from native search or journal
time. Live execution p95 still exceeded 288 ms in both main race
candidate runs, so queue relief alone did not meet the deadline.

Borrow's first ACK ranged 39.59--42.65 ms ordinary and
134.92--137.71 ms race; the main pairs did not miss the relative
restart guard. Ordinary borrow lost the first pair on live
deadlines, timely audits and packet p99; it passed against a
weaker shared control in the second pair. These are two observations
per policy, not a restart or serving non-inferiority result.

## Alternate 50/50 workload

| Build | Shared historical / live | Strict historical / live | Borrow historical / live |
| --- | --- | --- | --- |
| Ordinary | 200 / 200 | 200 / 181 | 200 / 196 |
| Race | 9 / 6 | 200 / 0 | 137 / 9 |

Each class had 200 offers; all policies met all 160 Capture
deadlines in this single triplet per build. Borrow improved live
over strict, but missed four ordinary live deadlines relative to
shared. This check does not justify retuning to either mix.

Ordinary and race Go suites passed the directed borrow tests,
cutoff and durable-journal assertions, the same 104-receipt crash
cut, and final exact replay. No race report. Late decode, audit
policy and the queue/worker budgets were fixed. The next test should
attribute live worker time per attempt and per publication phase
before another queue-only rescue. Nothing ran against production.

Replay with `bash research/goal8-archive-recall-borrow-v1/run.sh OUT`
and rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Recorded on Apple M4 with Go 1.27.4; the
runner isolates the Go build cache and disables module downloads.
