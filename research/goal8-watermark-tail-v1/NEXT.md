# Compare part selection without changing cadence

Use the 27-part threshold and four-part contiguous compaction in both
arms. The test arm selects the lowest aggregate input bytes among
windows within the last 32 frozen parts, retaining newest-on-tie
semantics and the existing 128 MiB merge input limit. The planner
reads at most 32 catalog entries under the existing capture of journal
authority, uses no disk or history, and does not change layout if
no eligible window exists. Bytes are a proxy, not a row, CPU, or
latency guarantee. Groups remain contiguous; authority revalidation,
input and output proof, ownership checks, and reclaim stay unchanged.
The current suffix remains the control.

Use the same 24-second serving workload, backup schedule, audit
budgets, and both existing seeds first. Include fixed with early
admission, both watermark selectors with and without backup, and an
untouched pair only after the design comparison. Require all 24
restores with exact pre-offer corpus cuts and receipts, unchanged
absolute and relative serving limits, and match the previous
process-death test around publication. Add a race wave that actually
starts a merge at the watermark. Separately count compaction input
bytes, rows and reselected merged outputs, and instrument clone,
sync, hash, validation, and publication boundaries. Compare with an
uninstrumented arm before interpreting latency. Falsify the rescue
if it reduces work but does not meet the full guard, or if it changes
the recovery or publication contract.
