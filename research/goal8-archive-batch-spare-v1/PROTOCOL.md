# Batch archive replacement and prepare the recycled spare

Replay the earlier consolidation and recycle component with four modes:
serial build plus fresh empty store, batched build, prepared spare, and
both. Use the pinned daemon, the already checkpointed private batch
transaction and the same native module in all arms. Mirror the four
modes in each build. Only a private replacement may use the new batch.
No API, startup, or production policy changes.

The batch commits the 16 ordinary same-tenant rows together. The
replacement is still closed, independently reopened, and checked
against all receipts before the manifest routes any reader to it. The
prepared spare is an additional, demonstrably empty closed file under
the same root. Only after the old route is gone, old readers release,
and retiring is durable, move it into the recycled path, then reopen
and validate it before making the spare writable. Recovery may create
an ordinary empty spare if the prepared path was already consumed.
Do not exchange this precursor for a new capacity or disk-byte claim.

Before each run, prepare any spare and measure that work separately.
Then offer 16 direct native writes at 40/s against an independent active
store and 40 exact archive lookups at 100/s through the generation
router. Begin maintenance 75 ms after first offer. Timings start at the
original due time, including queueing or descheduling. The worker waits
for source release if needed. Report merge plus recycle and the sum
with prep, alongside the foreground deadlines and tail durations.
This is real local I/O contention, but not EventFramed Capture with its
service/receipt layers, vector Recall, audits, a long run, or a matched
restart comparison.

Run all six process cuts and the missing-replacement refusal twice per
build: both flags off and both on. Preserve exact availability cutoff,
lease, payload/vector, and revision replay assertions. Compare the
maintenance window to 200 ms per eight offers as a planning budget,
not as evidence of sustained deadline coverage or power-loss safety.
