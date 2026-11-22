# Lossless one-file versus four-file SQLite WAL journals

Build the [snapshot population](../goal8-audit-snapshot-population-v1/PROTOCOL.md)
daemon in an isolated source copy with `app.patch`. The backend is
unchanged. Use fresh stores. The lab-only schema pins the number of
partition files in durable runtime state and refuses a missing
partition, a layout switch, or a partial backup. This is not a data
migration, prefix-expiry policy, or production backup solution.

Both arms store the existing gzip journal records in SQLite WAL
with synchronous FULL, one connection per file, and exact decoded
payload and tenant-ID checks. A stable digest chooses a partition
for both write and lookup. This changes independent checkpoint units
and physical placement, not the delayed-feedback or retry semantics.
Run focused race-enabled abrupt-process-exit, exact retry, wrong-
tenant, missing-layout and delayed-feedback-after-reopen tests.

Apply `driver.patch` to the 180-second preflight driver. Run one
fresh cell per arm with `EVENTFRAMED_LAB_JOURNAL_PARTITIONS=1`
then `=4` and no explicit maintenance (`sham`, `none`).
Keep the same fixed offer schedule, direct writes, two journal
slots, 25 ms background worker, and 16 MiB primary checkpoint
stress threshold. Record bytes for the primary and its replacement,
rank DB, all journal DBs, and relevant WAL, SHM and rollback
sidecars. Report each partition's peak and the peak of the sum
at a common sample time, not a sum of separate peaks.

Require a smaller observed journal unit plus exact cross-arm
recall parity, no serving misses or rejections, strict audit
freshness, normal restart/retirement checks and the 64 MiB
observed total-file screen for a candidate pass. The samples
do not bound transient allocation or the duration of future
SQLite checkpoints. No age-based deletion, durability relaxation,
provider calls, or production access.

```sh
d=research/goal8-journal-partitions-v1
node research/goal8-journal-arrival-shift-v1/verify.mjs --partitioned-journal \
  "$(cat "$d/daemon.sha256")" "$d/run-1.json.gz" "$d/run-4.json.gz"
```
