# Reserved initialization and sealed pair restore passed process cuts

The legacy owner-first sequence reproduced the failure: killing
it after the corpus owner was durable but before the journal
existed left no valid startup path. It refused embedded
fallback instead of silently creating an empty journal.

With an explicit reservation, recovery passed six startup cuts
in both ordinary and race builds: after reservation, during the
SQLite schema transaction, after staging, after the file link,
after synchronized installation, and after owner activation.
Every recovered pair accepted a receipt, reopened it exactly, and
accepted an equal retry. Pending state never enabled a legacy or
embedded open. An unreserved sidecar and a missing active sidecar
were refused. A resumed link did not leave another pathname to the
live SQLite inode. Unpublished staging files can remain after a
kill; the recovery path does not adopt them as the journal.

Paired backup held the Store writer fence while copying both
files. A concurrent Capture in the directed hold could not
publish until the fence released. Restore kept the pre-fence
corpus and receipt and excluded the later write. A native-only
backup of the bound store was refused, as was a bundle mixed
from two backups of the same owner. Process cuts after the
corpus copy or after both copies were refused without a seal;
a cut after the seal reopened the exact pair.

This is an exclusive maintenance prototype for an empty/new
DELETE/FULL journal. It does not migrate existing journals,
exercise physical power loss, or qualify a synchronized live
backup latency budget. The manifest detects accidental file
mixing, not an attacker who can rewrite the entire archive.
The directed backup timing includes a 10 ms artificial hold.
On this tiny fixture, the ordinary backup without the injected
hold took 32.83 ms, followed by a 34.64 ms restore. These are
single maintenance observations, not serving-tail measurements.

**Decision:** keep reserved startup and sealed pair restore
as correctness candidates. The next release gate is activation
and restoration under sustained service load, with explicit
quiescence and backup retention accounting. The DELETE/FULL lab
comparator, shipped baseline, and production remain unchanged.

Verify with `node score.mjs | diff -u summary.json -`.
Replay with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
The runner uses the pinned source, cached local modules and a
disposable Go build cache.
