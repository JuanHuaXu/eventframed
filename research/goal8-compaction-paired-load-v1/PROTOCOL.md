# Clone-based compaction under sustained paired-backup load

Replay fresh synthetic seeds 414197 and 786433 in four matched cap-four
Capture arms: rotation only, rotation plus backup, compaction without
backup, and compaction plus backup. Each ordinary wave offers 40
Capture/s, 100 Recall/s and 12 audits/s for 24 seconds with alternating
steady and clustered traffic. Keep prior offer deadlines, 5% paired
p99 guards, audit bounds and backup offer times. Increase only the
rotation pressure in all arms, to ten rotations per six-second block
at 495 through 4,995 ms, 500 ms apart. This crosses the 32-part backup
cap without changing the receipt or payload caps. All backup arms use
direct restore and backup-local APFS clones.

In compaction arms, each fourth successful rotation may enqueue one
ready compaction on a separate worker with a one-item pending queue.
Do not block rotation or serving on submission. Keep refused work,
publication conflicts and reclaim deferrals in the denominator. A
bounded final cleanup is measured separately from scheduled offers.

Measure live/retired names, root SQLite bytes and the contents of
sealed backup directories before and after final reclaim, including
logical size and the sum of per-file allocation counts. Shared APFS
extents make these counts unsuitable for claiming unique bytes freed.
Verify exact durable receipts, historical rows and all restored pairs.
Record graceful Store.Open as diagnostic only, not a crash-time gate.
Keep one clustered six-second race replay and the directed compaction
tests. Admission refusals and failed restores are never successful
backup offers. No expiry policy or production changes are part of
this trial.
