# Detach the native Capture write from the archive owner mutex

Only the native write leaves the owner lock. One pending intent at
a time; reserve the active file under the lock, persist the intent,
write native bytes, then reacquire the lock and recheck the
reservation before marking ready and publishing. A second Capture
is refused as busy. Pending native bytes are not a published
route. Leave SQLite manifest, journal and archive publication
under the original owner lock.

Directed tests park after the native write and require Recall
progress with exact old visibility, a busy competing Capture,
and stale old journal rejection after publication. Kill the
child before and after native write and check exact replay,
pending intent deletion or recovery, and next-revision Capture.
No claims about full disk, power loss, or shipping behavior.

Replay at 25% and 50% live in locked/detached/detached/locked
order for each mix and build. Keep four-worker verified startup,
three fresh pins, late decode, shared queues, bounded/as-of
audits, and the 104-receipt seed cut. Offer 160 Captures at 40/s
and 400 Recalls at 100/s. Seed waves unchanged.

Require ordinary serving non-inferiority in both mixes: no
loss of timely Capture or either Recall class, packet p99 and
first ACK within 10%, and 95% of paired timely audit yield.
For stress require improved timely live Recall in both mirrored
pairs at each mix, with Capture and history preserved and the
same restart, p99 and audit guards. Report absolute joint
targets separately. Time the same stale-publication windows.
