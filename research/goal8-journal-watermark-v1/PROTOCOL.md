# Early part admission and high-watermark compaction

Reuse the two synthetic failure-reproduction seeds and the unchanged
24-second part-pressure workload: 40 Capture/s, 100 Recall/s, 12
audits/s, 40 rotations and 24 backup offers per backup arm. Keep the
absolute deadlines, direct restore bounds and 5% relative p99 guards.
The five arms are late rotate-only backup, early rotate-only backup,
fixed-period compaction with early backup, high-watermark compaction
without backup, and high-watermark compaction with early backup.
The cap-four Capture queue is common to all arms.

Early admission checks frozen parts plus the captured active clone
and any pending predecessor under the same journal authority that
would be archived. Reject only a provable part-count overflow before
creating a stage or calling the corpus clone. Keep all later validation.
Measure early versus late refusals and the time held on those offers.

At 27 frozen parts, submit ready four-part compaction on the existing
separate worker, with a one-item pending queue and no blocking send.
Recheck the watermark when dequeuing. Keep conflicts, drops and obsolete
requests visible. The fixed policy submits every fourth rotation.
Record each work interval's overlap with backup calls, as association
only. Require exact restore and compare the high-watermark backup arm
against its own no-backup and the fixed early backup arm. Do not claim
untouched confirmation from these seeds.

Run controls proving the exact admitted bound and rejection without a
stage or corpus clone, the existing cut and ownership tests, and one
clustered race subset. No expiry, changed durability, loosened absolute
deadlines, or production changes are in scope.
