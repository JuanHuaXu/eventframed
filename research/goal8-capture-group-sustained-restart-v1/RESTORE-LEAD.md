# Restore-capacity follow-up

The current restore reads verified receipt payloads into a single map,
then imports them into a new active database. Its row and byte caps
bound that materialization. Archive sealing verifies component integrity
but does not currently certify that the restore consumer will admit the
pair. A durable seal alone is therefore not a recoverability certificate.

First, prevent a known-unrestorable pair from publishing a success seal.
Prefer exact row and payload-byte accounting from the same captured
journal generations, verified at reopen and immutable publication.
Check both dimensions before making the seal visible; fail closed if
accounting is unavailable. Record refusals separately from corruption
or deadlines. This closes a contract gap, but does not recover the
rejected offers or qualify sustained backup.

Then test installing the verified, already-separated generation files
into a private restore stage instead of flattening all payloads into
memory. Keep the same-owner corpus binding, immutable generation
checksums, duplicate-ID rejection and no-replace publication. Compare
with a bounded streaming import if direct installation cannot preserve
those invariants. Give the candidate explicit disk, row, component,
per-payload and cancellation limits; do not simply remove the previous
aggregate guard. Verify exact decoded contents against the source at
the published boundary and measure peak memory and restore wall time.
Require tamper, duplicate, wrong owner and process-cut tests and repeat
the full mixed-cadence replay. An admission-only refusal is a safe
failure, not a passing backup.
