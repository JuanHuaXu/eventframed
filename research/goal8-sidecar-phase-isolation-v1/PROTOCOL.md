# Phase isolation for repeated paired backups

Keep six-second steady/clustered 40 Capture/s, 100 Recall/s, and
12 historical audit/s waves, the same six backup offers, one slot,
and the same 65 ms start time, exact restore verification, and
absolute/relative gates. Use fresh seeds 612289 and 873991 with
rotated four-arm order: no backup, timed full seal, staggered
full seal, and stop-before-manifest diagnostic. Run the same
one-seed clustered race subset.

Staggered sealing waits 8 ms after each file sync and 8 ms after
both hashes. No I/O, permission, checksum or durability operation
is removed. The diagnostic performs the same syncs and hashes as
timed full seal but does not publish the manifest. It cleans
its private files and does not count as a backup. No production
configuration is changed.

Measure clone wall time, both file syncs, corpus hash, journal
hash, and manifest publication including its directory syncs.
Report median and p95 and matched near-offer tail p99. Phase
overlap is not causal attribution. The no-publication arm
isolates the omitted step plus different cleanup/cache effects,
not a drop-in faster backup. All offered real backups must
seal within 1,500 ms and restore. Process-cut tests exercise
the staggered path; they do not establish power-loss behavior.
