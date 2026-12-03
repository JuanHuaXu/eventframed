# Immutable SQLite journal generations: recovery and work accounting

Build a journal-component prototype using the pinned SQLite driver,
DELETE/FULL, an exclusive writer, and APFS snapshot clones. Keep older
closed files byte-identical. A durable authority names frozen segments
and one active segment. Prepare the successor, close and checksum the
old file, then atomically publish the new authority. On a cut before
publication the old authority still owns the old file. Unreferenced
preparations are retained, not silently adopted. No pruning in this test.

Archive references to frozen segments are local to the same owned root;
the active file is cloned and hashed. Restoration verifies the exact
bytes of every file, owner binding, and checks duplicate IDs. Check
equal retries and conflict refusal across rotation, independent active
suffixes, mutation refusal, exact reopened receipt sets, and cuts after
preparation, after hashing the closed segment, after authority commit,
and before and after the archive seal in both builds. The post-hash cut
was added after the first screen without changing the benchmark work.

Compare a single journal (full active clone/hash) with rotation every
32 receipts. Use 64, 256, and 512 deterministic 24 KiB prefix receipts
plus a 16-receipt suffix in both arms. Also archive every 16 receipts,
retaining all bundles until
verified, and report cumulative bytes hashed by maintenance, including
rotation, archive, and separately restore. Report foreground write,
rotation, archive, restore, open, and index-size measurements. Exact
parity is required. Component progress requires less cumulative seal
and rotation hash work under repeated publication and less hashing
for the final archive at every size. A first full confirmation still
requires the actual paired corpus, handler traffic and competing audits.

This is serial component timing, not serving p99, migration, bounded
retention, independent-device backup, or power-loss qualification.
Frozen IDs are indexed in RAM on open and frozen hashes are reverified;
that restart tax is part of the comparison, not hidden.
