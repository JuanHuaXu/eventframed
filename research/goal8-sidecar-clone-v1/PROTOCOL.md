# Copy-on-write paired backup under live handler load

Compare no backup, the sealed full-copy fence, and a short two-file
copy-on-write fence on the same APFS volume. Use the previous ordinary
matrix (seeds 108127 and 498331, steady and clustered, 40 Capture/s,
100 Recall/s, 24 background historical audits per two-second wave),
and the same clustered race subset. Keep the 100 ms serving, 20 ms
audit, and 5% relative p99 gates. The purpose is to isolate a storage
mechanism, not confirm performance on new seeds or on other filesystems.

Record fence time, backup finish, and restore time. Require each offered
backup to seal and restore exact prior corpus and matching receipts;
a refused clone is a failure. Separately exercise later source writes,
absence of a seal after a process death before publication, and exact
pair recovery after publication. No full-file copy fallback on clone
failure. The comparator and production baseline remain unchanged
unless all applicable gates pass.

The clone is local to an exclusively owned Store with a bound DELETE/FULL
journal; all logical writes or maintenance must stay within its fence.
Pin the native file with the engine mutex and clone its descriptor with
no index callbacks. The synced WAL is part of the clone and replayed on
restore; no native checkpoint is requested. Fence release may happen
before syncing and hashing because each cloned inode is independent.
This is not a redundant-device backup, power-loss test, or proof for
external writers, asynchronous WAL, or online format migration.
