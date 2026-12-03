# Durable pending handoff with off-lock validation

Use the previous SQLite DELETE/FULL journal, unchanged receipt table,
and exact physical file seal. For the off-lock candidate, prepare a
successor outside the writer mutex. Close the old database and publish
an authority naming both the new active file and the pending predecessor,
with a receipt count and content witness. Only then may the successor
accept writes. Check the old receipt witness and hash the exact closed
bytes outside the mutex; publish the frozen checksum in a second short
fence. Refuse backups while any predecessor is pending. Restart validates
and resolves a pending authoritative predecessor before accepting writes.

The receipt witness is a count and XOR of domain-separated SHA-256
digests of the length-bound ID and exact payload. It is an order-independent
internal corruption check under exclusive ownership, not authentication
against an editor who can rewrite the authority. Every archived physical
file still has its own exact-byte SHA-256. Compare the serial rotation
control with the same witness-maintenance instrumentation.

Directed tests: concurrent acknowledged writes while verification is
held, refusal of a concurrent rotation and backup, exact retry/restore,
valid SQLite payload tamper while pending, and process cuts at successor
preparation, durable pending handoff with an acknowledged successor
write, after verification, and after final publication. No fabricated
backups while the proof is missing.

In isolated serial SQLite service, seed 256 receipts of 96 KiB, then
offer 40 foreground puts at 2 ms intervals overlapping rotation.
Compare the two arms in three alternating matches. Time rotation wall
and writer fences, foreground p99 and worst, verified backup after
rotation, and restart verification. This is component queue pressure,
not actual Capture/Recall, and cannot qualify serving p99. Run directed
controls under the race detector as well. No production change.
