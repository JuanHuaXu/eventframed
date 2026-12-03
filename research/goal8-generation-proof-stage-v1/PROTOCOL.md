# Proof-pinned staging and bounded generation restore

Retest native pairing with the same six-second workload, offer schedule,
three deliberately overlapping rotations and the same two seeds as
the previous checkpoint. Compare no backup, fixed-timer single sidecar,
generation with refusal, and generation with proof-pinned staging. Both
generation arms use bulk restore so the admission comparison does not
hide a different restore path. Check the existing absolute and relative
gates; each positive arm still needs six verified on-time backups.
Run one clustered race subset. All expired offers count as failures.

During pending state capture the active suffix, corpus, verified prefix
descriptors and pending predecessor identity under the original writer
fence; release it before waiting. Verify that the captured prefix is
unchanged and consume only the matching next durable descriptor.
Do not recapture if active state advances or a newer generation appears.
No manifest can appear before proof; the original 1,400 ms admission
and 1,500 ms completion deadlines still apply. Expired private stages
must be removed without touching sealed bundles.

Bulk restore checks each physical digest, owner and receipt ID binding,
caps the rebuilt transaction at 2,048 rows/64 MiB payload, and compares
reopened corpus snapshot and row witnesses inside a fresh sibling
directory. Publish with a no-replace rename and sync the parent.
The decoded scan enforces the same aggregate bounds; it does not bound
an individual SQLite driver's temporary row allocation. Measure bulk
cost and compare group refusal with the same binary; the prior per-row
generation restore is a historical baseline. Verify pending-wait,
timeout, no-future receipts, exact bulk content, tamper and no-replace
controls. No retention or power-loss claim.
