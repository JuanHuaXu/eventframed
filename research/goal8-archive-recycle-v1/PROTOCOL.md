# Consolidate two archives and recycle one source behind a reader lease

Use the pinned EventFramed Store and SQLite WAL with synchronous FULL.
Seed two eight-row immutable source files. Build one replacement at a
fixed private path, using ordinary per-row durable writes. Verify source
counts, full payloads and vectors; close and independently reopen the
replacement and verify its exact inventory before publishing. Atomically
switch the read route for all 16 historical receipts; keep their IDs,
digests and revisions unchanged. There are at most three native paths
plus SQLite state. This is a file-count fixture, not a disk-byte bound.

Each pinned view holds the physical handles and visible revision at
acquisition. New views must not keep the old sources alive. While an old
view holds source zero, recycle must refuse without changing the durable
phase. After that pin releases, commit retiring, close the old handle,
remove and recreate only the known source-zero path, then publish spare
and write a new revision with the usual intent/native/receipt sequence.
Keep a new archive view pinned across recycle to show independence.

Kill and reap the worker after replacement proof, during and after
route commit, after unlink, after recreate, and after the new native
write. Reopen to the durable route, verify all historical records,
resume known incomplete work, and recover the successor exactly once.
In a separate root, remove access to the published replacement and
require startup to refuse without retiring the old source. Check exact
historical and cutoff reads across publication, reuse and restart.

Report the observed merge, path recycle and checked reopen durations
separately. This is a single consolidation and reuse trial, not a
steady-state loop, a side-by-side gate comparison, vector Recall,
power-loss qualification, or a production change.
