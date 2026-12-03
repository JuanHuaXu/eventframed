# Sidecar checksum read policy under sustained serving

Replay the six-second 40 Capture/s, 100 Recall/s, and
12 historical audit/s waves, same six 65 ms timed backup
offers, one slot, and exact restore checks. Match four arms:
no backup, existing streaming SHA-256, 256 KiB cached reader,
and the same 256 KiB reader with Darwin F_NOCACHE on its
private sidecar descriptor. Use fresh seeds 578419 and 767267
in steady and clustered profiles; run one clustered race subset.
Do not change corpus hashing, clone, sync or publication.
An unsupported cache flag is an error, not silent fallback.

Record bytes, reads, time in file reads and time feeding SHA-256
for both explicit readers. These are elapsed spans, not CPU
utilization. The unchanged reference measures combined phase time.
Check identical digests around chunk boundaries, reject symlinks
and expired input, restore all sealed bundles with the existing
validator, and cut the no-cache path before and after manifest.
Compare combined hash median/p95 and matched near-offer Capture
and Recall p99. Keep all six offers and unchanged completion,
absolute serving/audit, and 5% relative p99 joint gates.

F_NOCACHE is per descriptor on Darwin; this is not a guarantee
of physical disk reads, cache eviction, or equivalent behavior
on other filesystems. No production or network use.
