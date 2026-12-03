# Staging before serial sync is the stronger serving candidate

The two reused synthetic seeds each ran all three sync policies
under both the fixed-period and part-pressure compaction fixtures.
All 288 ordinary backup offers sealed by deadline and later restored
the exact corpus and receipt cuts. Durations are in milliseconds.

| Seed | Compaction | Sync policy | File sync wall p95 | Sum of file durations p95 | Post-callback seal p95 | Capture / Recall / audit p99 | Deadline misses C / R / A |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 414197 | Fixed | Interleaved | 52.17 | 50.46 | 123.44 | 67.11 / 74.72 / 15.10 | 3 / 13 / 0 |
| 414197 | Fixed | Staged serial | 11.76 | 11.76 | 71.98 | 49.00 / 51.08 / 12.34 | 0 / 0 / 0 |
| 414197 | Fixed | Staged two-worker | 4.53 | 9.04 | 64.10 | 48.22 / 50.29 / 31.36 | 0 / 0 / 3 |
| 414197 | Watermark | Interleaved | 119.05 | 115.08 | 216.86 | 60.81 / 78.33 / 12.98 | 0 / 2 / 0 |
| 414197 | Watermark | Staged serial | 34.55 | 34.55 | 154.88 | 57.27 / 68.61 / 9.94 | 0 / 5 / 0 |
| 414197 | Watermark | Staged two-worker | 15.76 | 27.49 | 133.81 | 84.93 / 89.72 / 11.28 | 5 / 22 / 0 |
| 786433 | Fixed | Interleaved | 53.49 | 51.22 | 111.92 | 46.78 / 48.57 / 25.26 | 0 / 0 / 3 |
| 786433 | Fixed | Staged serial | 11.77 | 11.77 | 65.98 | 43.17 / 43.91 / 19.25 | 0 / 0 / 0 |
| 786433 | Fixed | Staged two-worker | 11.71 | 17.08 | 67.02 | 43.36 / 44.13 / 13.54 | 0 / 0 / 0 |
| 786433 | Watermark | Interleaved | 127.02 | 122.08 | 196.36 | 54.69 / 90.36 / 26.33 | 0 / 19 / 3 |
| 786433 | Watermark | Staged serial | 12.49 | 12.48 | 72.75 | 41.50 / 44.55 / 11.03 | 0 / 0 / 0 |
| 786433 | Watermark | Staged two-worker | 9.54 | 16.45 | 82.21 | 44.20 / 44.30 / 10.46 | 0 / 0 / 0 |

Staging cut the sum-of-file-sync p95 in all four ordinary pairs,
so the result is not just removal of clone gaps from that clock.
The post-callback seal p95 fell by 29-63% with staged serial.
Both fixed-schedule serial runs made every serving deadline;
under watermark pressure, serial met all deadlines on one of two
seeds. These are traces of complete operations, not measurements of
which filesystem mechanism made the calls faster.

Across 23, 23, 23 and 24 equal-offer, equal-part-count matches in
the four contexts, parallel reduced the sync span p95 from 11.76
to 4.53, 34.55 to 12.06, 11.77 to 11.71, and 12.49 to 9.54 ms,
respectively. Context order is fixed then watermark for each seed.
It met the full serving gate only in the second fixed-schedule
wave. It missed audits in the first fixed wave, Capture and Recall
deadlines in the first watermark wave, and the 5% Capture guard
against staged serial in the second watermark wave. Faster syncs
did not consistently shorten the archive call, much less serving.

Graceful Open ranged from 59.69 to 62.45 ms for staged serial
and 59.69 to 62.86 ms for interleaving, across different catalog
shapes. This is not restart-speed non-inferiority. Directed
checks cover publication process cuts separately.

In the clustered six-second race replay, all three arms restored
6/6 pairs without a race report. For interleaved, staged serial,
and staged parallel, Capture missed 111, 73, and 56 deadlines;
Recall missed 430, 417, and 426. No audit deadline was missed.
These runs do not qualify serving latency. The directed paired
failure waited for the other in-flight sync and did not publish;
the directory-failure and pre-publication process-cut cases
also left no success manifest. The post-publication cut and
reclaim controls reopened the exact archived cuts.

**Decision:** retain staging before serial sync, especially at the
fixed frequency, as the next [untouched confirmation candidate](NEXT.md).
Retire two-worker sync as the primary serving rescue for this
fixture. Keep the existing baseline and defaults until staged
serial passes an untraced fresh-seed comparison that includes a
no-backup control.

Re-score the saved evidence with `node score.mjs | diff -u summary.json -`
and run `node --test score.test.mjs`. The negative controls reject
an unjoined file, more than two in flight, and impossible overlapping
duration accounting. Replay on Darwin/arm64 and APFS with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
