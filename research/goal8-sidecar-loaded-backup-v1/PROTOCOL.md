# Backup progress and handler latency under mixed load

Compare no maintenance, the write-fenced paired backup from
22cfdb32, and an optimistic one-shot copy that seals only if both
stores are unchanged. Use bound DELETE/FULL, four Recall workers,
actual pinned EventFramed handlers in-process and the same
ready-only historical audit lane. Run two fresh seeds at 40
Capture/s and 100 Recall/s for two seconds, under steady and
clustered arrivals, plus 24 audits per wave. Make a backup offer
once per wave at a fixed phase. No extra retries in the measured
window. A rejected copy counts as no backup, not low latency.

The optimistic proof is limited to an exclusively owned Store
with append-only SQLite journals and no external writers. Sample
native exact commit LSN, model snapshot, and SQLite journal row
count under the writer fence both before and after the copy.
Both copies are taken between stamps. Identical stamps are
necessary to seal; if any stamp changes reject without a manifest.
This is not a general proof for updates or deletes in SQLite.
After verification the private bytes no longer depend on the live
view. Reject native-only backups as before.

Directed tests force a corpus write and a journal-only append
between stamps and require no manifest. A quiescent optimistic
backup must restore exact prior data. Restore all sealed timings
to fresh directories and verify corpus prefix, journal contents,
and presence of every acknowledged pre-offer receipt. Entries
committed before HTTP acknowledgment can also legitimately appear.
Verify late/failed/refused offers, audit cutoff, durability and
process-close behavior from the previous harness. Record ordinary
100 ms foreground, 20 ms audit, and 5% relative p99 guards. Also
report backup finish/stale status, time, and restored inventory.
Race build is for correctness stress, not a speed claim.
