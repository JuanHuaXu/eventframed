# One final checkpoint sync on a private image

Use the previous two-wave full-backlog synthetic workload: staged SIGKILL
restart, 96 then 160 Captures at 40/s, 400 Recalls at 100/s in each wave,
and background audits. Compare two controls and two candidates per build
in control/candidate/candidate/control order. Do not enable per-offer
Capture tracing in either arm. Keep crash recovery, compaction, publication
and Recall policy matched.

The candidate can apply only to a newly built, not yet referenced eight-row
image, after the first fresh Capture has enabled live-eight placement.
Do not modify startup, other widths, adopted prepared images, the append
engine or ordinary close. Replace the checkpoint's first sync with a
deferred barrier; retain the real sync after the header write. Keep format,
independent reopen, record fingerprints and checked manifest update.
If any private flush, checkpoint, final sync or close fails, do not publish.
The original append rows and receipts remain the authority until commit.

Cut the builder process before and after final sync and before, during and
after manifest publication. Reopen the root only after the previous process
is reaped. Check orphan quarantine, unchanged source receipts and exact
replay. Inject a final-sync failure and verify the append manifest is
unchanged. Retain inherited reclaim, image-cap, audit and Recall checks.
Process death does not simulate lost or reordered disk writes.

Report synchronous eight-row close medians and number of verified private
publications, original-offer Capture and Recall deadlines, and exit to first
fresh ACK. A faster close is a component result, not a baseline promotion.
Reject promotion if the joint serving or correctness gates fail. A later
power-loss review, including filesystem and directory persistence behavior,
is required for any production durability claim.
