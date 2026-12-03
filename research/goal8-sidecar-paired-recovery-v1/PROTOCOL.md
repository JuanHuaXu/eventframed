# Recover interrupted binding and seal paired journal backups

Qualify the explicit DELETE/FULL research mode on the pinned
EventFramed storage implementation. No migration of an existing
corpus or change to the prior WAL control. Startup is exclusive,
before handlers run. Compare the old owner-first initialization
with a durable reservation, fresh temporary SQLite initialization,
publish-if-absent, validation and final activation. Only an exact
reservation can authorize resuming a partially initialized pair.
The default embedded mode must refuse a pending reservation.
Do not adopt an orphan file, discard an unrecognized file, or
fall back if an activated sidecar is missing.

Use process kills at durable reservation, in the SQLite schema
transaction, after staging, after linking, after installation
and after owner activation. Reopen, retry, and check
exact receipts. Also demonstrate the old owner-only crash symptom
and test mismatched/unreserved input. Staging files abandoned by
process death are never reused. Directory/file sync is part of
the protocol, but the tests are not host power-loss claims.

For backup, hold one Store writer fence across both files and
record the exact corpus snapshot. Use a native backup and a
transaction-consistent SQLite copy, synchronize both, hash their
bytes and publish a manifest last. Do not overwrite an existing
bundle, and refuse native-only backup on a bound store. Validate
both files before installing a fresh restore. The manifest is
for accidental mismatch detection, not an attacker-proof signature.

Check prefix-only restore, later-write exclusion, exact
acknowledged journal/corpus pairing, a held fence with an
overlapping writer, refusal of incomplete and mixed bundles,
and ordinary/race parity. Measure setup, backup hold and restore
time, but do not infer serving latency from these maintenance
tests. No production changes.
