# Test bounded frozen-file sync concurrency

The measured frozen-file sync calls are mandatory under the current
seal contract. Do not replace them with directory sync, acknowledge
before they finish, or move them outside the archive lease. Test
whether two syncs in flight can complete the same proof sooner.

Use three arms: the current clone/sync interleave, staging all frozen
clones then syncing them serially, and the same staging with at most
two syncs in flight. The staged serial control distinguishes a change
in ordering from a change in concurrency. Bound the workers across
the isolated backup lane, not per file. The final directory sync,
verification, and manifest publication follow a successful join.
An error or cancellation stops admitting work, joins already
started syncs, and leaves no success manifest. No change is made
to part limits, receipt checks, retained-file integrity, or lease
release. In-flight sync is not assumed to be cancellable.

Exercise failures before the first sync, during a paired sync,
before directory sync, and after publication. Check exact restores,
absence of a seal when not committed, and archived-prefix survival
through compaction and reclaim. Compare a fixed-schedule and
part-pressure fixture with the unchanged serving gates. Measure
completed sync count, wall duration from first start to last
completion, sum of per-file durations, foreground tails, and
deadline misses; concurrently timed durations cannot be added to
the serial accounting used in this checkpoint. If a smaller
per-archive wall span merely moves contention into Recall or
Capture, retain it only as diagnostic evidence.
