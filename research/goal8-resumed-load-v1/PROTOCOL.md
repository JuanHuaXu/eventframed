# Goal 8: Resume load over the retained compacted corpus

Use the same daemon and storage policy as local full-backlog baseline
`9bae120e`. Compare the old selector and idle fallback in mirrored
A/B/B/A order in ordinary and race builds. Start from eight acknowledged
rows at process death and staged readiness. Run two waves of 96
jittered Captures at a nominal 40/sec and 400 Recalls at 100/sec.
Between waves, wait for the first manifest/replay and idle-catch-up
observations, retaining all rows and keeping the process and socket.
Give second-wave captures distinct IDs. Recall both fixed historical
cutoffs in each wave, and require exact ACK retirement and replay.

Report 96/96 timely Captures and at least 396/400 timely exact Recalls
as separate per-wave gates, with 100 ms per offer. Report first and
final image counts, all image cardinalities, the post-placement active
image peak/steps at the cap of 20, and audit counts/age across both
waves. Retain the original eight-image first-wave reference, but do
not apply it to the second wave: 200 retained rows require at least 13
images at 16 rows per image. This does not test capacity beyond 200
rows, unbounded retention, power loss, or many different arrival patterns.
It is designed to exercise compaction after a noncanonical image already
exists, not tune its choice or change any policy.

Run `bash run.sh /existing/output` with pinned cached dependencies.
No production data, runtime updates, or GitHub writes.
