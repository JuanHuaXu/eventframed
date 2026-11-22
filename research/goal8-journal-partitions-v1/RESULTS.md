# Four journal files shrink the largest unit, not total storage

The [protocol](PROTOCOL.md) compared one and four gzip-backed
SQLite WAL journal files. Both used FULL synchronous writes,
two journal admission slots, and the same offered schedule
with audits enabled. Each arm received 21,600 requests over
180 active seconds, with no explicit maintenance.

| Layout | Recall p99 | Over 100 ms | Peak largest journal unit | Peak all files | End all files |
| --- | ---: | ---: | ---: | ---: | ---: |
| One file | 22.48 ms | 9 | 80.93 MiB | 187.72 MiB | 111.63 MiB |
| Four files | 23.43 ms | 9 | 23.31 MiB | 197.23 MiB | 122.09 MiB |

Four files reduced the maximum observed journal unit by 71.2%,
but total sampled peak rose by 5.1%. The four journal files and
their sidecars occupied 91.39 MiB together at the end, compared
with 80.93 MiB for the one-file journal and sidecars. Both
primary files ended at 30.65 MiB. The primary and temporary
compaction file peaked at 107.69 MiB sampled in both arms.
Neither layout met the 64 MiB all-file screen. Smaller physical
files are not proof of bounded checkpoint work.

All 43,200 requests completed without rejections or observed
tenant/time leaks, and all 17,280 ordered recall digests matched
across arms. Indexed before/after restart probes matched
within each store; retired-ID retry returned 410. Both arms
completed all 2,723 accepted audits within one second, without
stale, failed, dropped or outstanding jobs. Audit coverage and
usefulness were not measured. Both arms had nine serving misses
overlapping the same late primary checkpoint and inline
compaction, lasting about 169 ms. Changing the journal file count
did not eliminate that primary-store bottleneck.

The [race tests](test.txt) checked abrupt process exit and exact
reopen for 64 acknowledged journal entries across both layouts,
idempotent retries, changed-payload conflict, wrong-tenant lookup,
and fail-closed layout, missing-file and incomplete backup checks.
[Delayed feedback tests](feedback.txt) exercised signed outcomes
against a pre-reopen recall at an older as-of time, counted once
despite retry. There is no tested expiry policy.

A separate `layout-hardening.patch` binds sidecars to a durable
layout identity and file ordinal and never creates the journal
schema when reopening. [Race checks](hardened.txt) verified that
a different store's valid SQLite file at the expected path is
refused. This is a follow-up format that rejects the measured
layout, not a performance claim about a new binary.

**Baseline decision:** No promotion. Keep the smaller journal
unit and the exact isolation/feedback evidence. Next measure
SQLite page utilization or test packed durable payload segments
with a small index before adding more shards. Separately address
primary checkpoint headroom. Preserve immutable journal lookup,
late feedback, restart and the full disk accounting. No
production changes.

[Verified summary](summary.json), raw trials
[one](run-1.json.gz) and [four](run-4.json.gz).
