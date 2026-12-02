# Goal 8: Attribute pair-reclaim time

Reconstruct checkpoint `046894e9` with the published native dependency.
Use its warm-control and memo arms, ordinary ABBA and one race pair.
The fixture offers 96 Captures at 40/sec and 400 Recalls at 100/sec.
Timing is enabled in both arms. Do not change admission, lock ownership,
durability ordering, or startup's single-row recovery path.

For completed two-row native reclaims timed from the start of each attempt
in the 2,475 ms load window, report p50, p95, and sum for:
owner lock wait, manifest lookup and pin checks, sealed-image digest
reads, append digest reads, native delete (including its preflight),
post-delete hook, and SQLite retirement transaction. Count pinned,
marker-only, already-retired, and error attempts separately. Output is
written after the owner mutex unlocks; it still costs the worker a line
per attempt. The follow-up profiling pass attaches the pinned dependency's
transaction timing hook to successful native deletes and breaks out agency
preflight separately. These are subspans of native delete, not additional
reclaim time. Treat this as intraprocess attribution, not a latency
non-inferiority test or an explanation of all *reclaim* wrapper time.

Also check exact Recall, receipt replay and retirement, warm handoff,
startup/drain and pair-resume guards in both builds. Run with
`bash research/goal8-reclaim-phases-v1/run.sh /existing/output`. The script
uses cached dependencies and a temporary Go build cache.
