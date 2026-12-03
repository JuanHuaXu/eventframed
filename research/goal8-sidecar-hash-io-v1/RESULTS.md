# Sidecar cache bypass increased read cost

All sixteen ordinary waves met the 100 ms serving and 20 ms
historical-audit deadlines. Each backup arm sealed and verified
24/24 pairs on time. Every checked corpus prefix, acknowledged
pre-offer receipt, and existing checksum matched on restore.

| Reader | Sidecar hash median / p95 | Time inside reads median / p95 | Backup completion range | Ordinary joint passes |
| --- | ---: | ---: | ---: | ---: |
| Existing streaming SHA-256 | 7.88 / 11.89 ms | not split | 83.91-101.84 ms | 0/4 |
| Cached 256 KiB SHA-256 | 7.92 / 13.54 ms | 2.78 / 7.78 ms | 81.84-100.87 ms | 1/4 |
| F_NOCACHE 256 KiB SHA-256 | 16.20 / 28.90 ms | 11.92 / 22.88 ms | 83.95-115.07 ms | 1/4 |

Median time feeding SHA-256 was 4.91 ms cached and 4.76 ms
uncached. The extra elapsed time accumulated mainly in reads.
Separate medians and p95s are not additive; these are elapsed
times, not CPU accounting or evidence of which blocks the disk
served versus the filesystem cache. The p95s summarize 24
samples per arm, not tight population estimates.

The cached reader and cache-bypass reader both passed the joint
gate in clustered seed 578419 only. Neither consistently improved
near-offer tails: for example, in steady 578419, near-offer Recall
p99 was 12.20 ms without backup, 14.18 ms with streaming,
18.35 ms with the cached reader, and 15.04 ms with cache bypass.
The unchanged reader itself met neither steady nor clustered
relative guards jointly on these fresh seeds. It remains a
matched control, not a qualified serving default.

The ordinary and race controls verified exact digests across
buffer boundaries, rejected a symlink and canceled input,
refused all unsealed process cuts, and restored the committed
no-cache cut. The clustered race build reported no data race
and restored 18/18 pairs; its no-backup control missed 144
Capture and 494 Recall deadlines, so its timing does not
qualify ordinary serving performance.

**Decision:** retire cache bypass as a serving rescue on this
APFS host. The cached reader is a diagnostic component, not a
baseline move. Work next on how many journal bytes must be
read per backup: test an immutable, checkpointed journal prefix
with verified size, identity, and exact-byte checksums, plus the
active suffix. That requires its own retention, generation
handoff, and process recovery tests. Do not infer that a digest
of the changed rows verifies the whole backup file.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
Apple documents the per-descriptor cache flag in its
[fcntl manual](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/fcntl.2.html).
