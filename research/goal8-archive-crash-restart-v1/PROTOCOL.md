# Two-wave archive restart with unpublished source retirement

Compare batch and manifest-proven cutoff pruning with and without a
prepared spare. Use matched three-slot, eight-row admission and a
common cap of 16 retained 16-row archives plus one reserved prep path.
Do not move any capacity, proof, or Recall rule between arms. Alternate
prepared/batch-only/batch-only/prepared for ordinary and race builds.

Seed eight rows. In a child process offer 96 Captures at 40/s,
400 native vector Recalls at 100/s, and 50 bounded payload audits.
Hold only the sixth archive until the wave completes so that its two
frozen sources and the active lane contain 24 outstanding rows. Require
104 acknowledged receipts. Publish the sixth archive, then SIGKILL
immediately after the route commit and before source cleanup. The parent
must reap the child, independently reopen, recover the 104 original
receipts and finish both source retirements. Record exit-to-checked-ready.

Without a synthetic readiness warm-up, offer 160 further Captures
at 40/s, 400 Recalls at 100/s and 50 audits from that same recovered
store. Measure the first new ACK relative to process exit, and all
serving deadlines relative to their offered times. Maintain identical
cutoffs, bounded queues, native inventory checks, replay checks and
file-path caps. On final clean reopen, require exact receipt and route
equality against the final ledger.

This layer tests the previously measured native harness with same-root
process-death recovery, not a new daemon exec, Lab gateway, HTTP or
ranking-stage integration. Exit time is observed at child reap and
reopen occurs in the existing parent. It does not test loss of disk
writes, a pre-commit cut, continuous archive compaction beyond the
declared cap, or readiness in production.
