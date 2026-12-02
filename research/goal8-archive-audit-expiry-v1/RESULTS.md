# Expiry improves audit freshness under saturation but does not qualify for promotion

**Keep FIFO as the comparison baseline.** The policy retired no jobs
in ordinary builds and did not reach the required ordinary audit
gain. Under race stress, three pairs improved timely audit yield
by at least 5%, but one lighter-live pair failed the packet-p99
guard. No joint baseline change.

| Race seed / live mix | Timely audits FIFO / expiry | Expired | Timely live FIFO / expiry | Packet p99 FIFO / expiry (ms) | First ACK FIFO / expiry (ms) |
| --- | --- | --- | --- | --- | --- |
| 17 / 25% | 183 / 197 | 2 | 99 / 99 | 42.71 / 48.71 | 99.88 / 99.75 |
| 31 / 25% | 189 / 190 | 2 | 99 / 99 | 48.79 / 44.29 | 98.52 / 98.77 |
| 53 / 50% | 145 / 173 | 16 | 195 / 199 | 55.90 / 55.15 | 101.90 / 98.71 |
| 79 / 50% | 134 / 162 | 24 | 197 / 198 | 52.07 / 57.05 | 99.13 / 99.36 |

All runs met all 160 Capture deadlines and all historical
Recall deadlines. Live denominators are 100 and 200. No Recall
queue refusals or late returned packets were observed; the misses
were conflicts. Timely audit means successful completion within
25 ms of enqueue, with every accepted job reconciled across
completed, stale, failed and expired counts. The four candidate
race restarts were below 100 ms, but live serving was not perfect.

Race FIFO returned 80 late completed audits; 63 had already
spent at least 25 ms waiting at execution start. Race expiry
returned only 19 late completed audits, none of which had
already waited 25 ms. It retired 44 jobs without execution.
This is strongest at 50% live, where timely audits gained 28
in both pairs. Matching offered schedules does not make runtime
contention identical or identify the effect of every retirement.

All ordinary Capture and Recall offers were timely and all four
ordinary pair guards passed. Timely ordinary audits were
234/236/270/268 for FIFO and 228/233/264/262 for expiry in
seed order. No ordinary audit expired; those differences cannot
be attributed to executed retirements. The race condition is
useful feedstock for saturation-specific queue hygiene, not a
general freshness improvement or evidence of downstream utility.

Both Go suites passed. The directed test checked the 25 ms
boundary, and the loaded runs preserved the original as-of
proof, exact journal accounting, 104-receipt crash recovery
and final acknowledged receipt replay. No network calls or
production behavior.

Replay with `bash research/goal8-archive-audit-expiry-v1/run.sh OUT`.
Rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, disposable Go cache.
