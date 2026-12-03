# Verified generation installation versus bounded map restore

Replay both 24-second mixed-cadence seeds from the failed restore soak,
with cap-four Capture throughout: no backup, bounded map restore, and
verified generation installation. Preserve the 40/100/12 offers per
second, audit scan bound, rotation/admission schedule, six-second race
subset and all original serving/relative/backup gates. These are
matched failure-reproduction seeds, not untouched confirmation.

The candidate bounds a paired archive to 512 MiB of copied file data,
32 source journal parts, 4,096 receipts, 256 KiB per payload, 512 bytes
per receipt ID, and 64 KiB per manifest. Pre-seal admission checks
the same snapshot's source sizes, owners and SQL-derived row/payload
limits outside the corpus fence. Unknown or over-budget pairs must
not publish a successful seal. Keep the legacy 64 MiB/2,048-row
materializing control unchanged.

Restore must verify copied bytes, preserve the receipt-bearing parts
as immutable generations, and start with an empty mutable successor.
Validate the owner, unique IDs, snapshot and exact pre-offer receipts
before or at the same boundaries as the control. Stage outside the
destination, sync, and publish by no-replace rename. Enforce cancellation
before publication; after publication, verify the resulting root.
Test oversized, duplicate, wrong-owner, tampered and canceled inputs,
and process cuts immediately before and after installation.

Report sealed versus verified pairs, p99 from all offers, median and
max restore/test-open time, and Go cumulative allocation separately.
Allocation is a component measurement, not peak RSS. Do not infer
power-loss or production readiness from the process cuts.
