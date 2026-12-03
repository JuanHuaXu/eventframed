# Bounded immutable generation compaction

Run paired 40-rotation synthetic journal trials with compaction disabled
and with ready cohorts of four frozen parts. Offer retained paired
backups after rotations 8, 16, 24, 32, and 40. Keep the existing direct
restore limits, no TTL or receipt expiry, and original verification.
Use a concurrent append loop and compare receipt p99 descriptively;
this isolates part pressure, not a new serving-rate qualification.

New local seals own copy-on-write clones inside the bundle, not hard
links that share live bytes on archive mutation. Old nonlocal
manifests must pin their original paths. An archive lease covers the
period from catalog capture until seal or abort. Compact data outside
the receipt mutex, then serialize and atomically publish the new
authority after proof of unchanged source parts. The destination must
contain every selected ID and exact payload; reject duplicates and
unverified parts. Remap live lookups only to durable verified parts.
Reclaim only retired paths proved unnecessary for any in-flight or
sealed archive. Keep unrelated paths and old-style backups intact.

Add directed tests for in-flight archive protection, legacy pins,
receipt parity, restart, and actual process cuts immediately before
and after authority publication. A broken archived prefix or lost
receipt is a hard failure even if admission stays under the part cap.
Measure compact build/publish time, live versus retained part counts,
archive restores and receipt p99. Do not infer full serving, payload
retention, abandoned-stage cleanup, or power-loss guarantees.
