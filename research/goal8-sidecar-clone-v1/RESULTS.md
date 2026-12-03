# APFS clone removed the backup stall but missed the serving guard

The ordinary screen completed all twelve waves under the frozen
40 Capture/s, 100 Recall/s, and 24 audits per wave schedule. Every
offered foreground request and historical audit met the absolute
deadline in those waves. All eight offered backups (four fenced
full copies and four clones) sealed and restored the expected
corpus prefix and checked durable receipts. Both cloned files
remained independent of subsequent source writes in the directed
test. Unexpected SQLite companion files were refused.

| Ordinary metric | No backup | Fenced full copy | APFS clone |
| --- | ---: | ---: | ---: |
| Clustered Capture p99 | 34.50-35.94 ms | 67.62-76.17 ms | 34.80-48.49 ms |
| Clustered Recall p99 | 36.90-37.98 ms | 67.12-82.09 ms | 46.59-49.46 ms |
| Backup wall time (all profiles) | n/a | 42.93-62.87 ms | 26.09-45.44 ms |
| Measured clone fence hold | n/a | not instrumented | 0.43-0.77 ms |
| Verified restore open time (all profiles) | n/a | 33.72-38.33 ms | 35.66-40.45 ms |

The clone improved Capture and Recall p99 relative to full copy
in each matched wave, but met both 5% relative guards in none of
the four ordinary profiles. Restore open time includes file
validation and copy as well as database recovery. This is not a
normal restart benchmark and does not establish restore parity
on larger or older WAL-heavy stores. A short measured application
fence is not a bound on end-to-end serving latency: syncing and
sealing after release still consumes host resources. These traces
do not attribute the remaining tail to a particular phase.

The clustered race subset restored both offered pairs and reported
no race. Recall deadline misses were 63/200 with no backup,
118/200 with full copy, and 111/200 with cloning. The directed
process cuts refused bundles before seal and restored after seal
in both builds. Race timings stress correctness but are not
ordinary-build performance estimates.

**Decision:** keep the bounded physical capture mechanism for
follow-up. Retire the one-shot unfenced backup as a sustained-load
alternative: it produced stale copies and stalled in the prior
screen. The candidate for the next test is a bounded, off-peak
sync/hash/seal service with measured completion and storage
pressure; don't move its time or failures out of the denominator.
Fenced maintenance and the four-worker DELETE/FULL serving
comparator remain unchanged, as do the shipped pin and production.

Verify the synthetic archive with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
No automatic live backup, external writes, or host power-loss tests were
enabled. This mechanism needs filesystem support and does not provide
independent-device redundancy.
