# Test a transactional delta index without changing the recovery contract

The measured first Capture bottleneck is fallback index
construction in native transaction preparation. Retain durable
WAL sync, group receipt publication, and the reaped-exit to
first-ACK clock. Tuning queue wake-up or making the ready flag
earlier would not remove the measured work.

Use the existing exact Flat/delta-index feedstock to create
separate fresh matched fixtures, not a silent index change
on existing data. Check per-collection record counts and
actual prepared-delta versus rebuild paths. Compare the same
workload with and without the verified maintenance checkpoint
so a temporary restart shortcut cannot hide a slow first
write. Keep same-cut query/availability probes through crash
and rebuild. When the two index algorithms rank differently,
measure accuracy against exact ground truth instead of claiming
parity. Include the capture-heavy tenant in those probes; the
current read-heavy tenant is much smaller.

On larger collections, keep exact Flat's scan cost visible
and do not change the deployed index on the strength of this
small synthetic corpus. If fallback builds are necessary
above the Flat budget, test an actually transactional,
order-preserving HNSW delta path with abort-before-WAL,
ambiguous commit, re-open and retain-on-failure checks. A
faster acknowledgment that moves index publication out of
the coherent read boundary is not a valid rescue.
