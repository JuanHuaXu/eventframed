# Rescue candidates for backup serving cost

Keep the verified merge and archived-clone invariants. Schedule and
admission were separate issues in this experiment: compaction prevented
part-cap refusals, but fixed-frequency compaction plus backup still
exceeded the relative serving target.

1. Check part-count admission at the captured journal boundary before
   cloning the corpus or journal files. A part-count refusal needs no
   copied stage. Keep post-capture checks for mutable byte counts,
   ownership, proof, and eventual completeness. This reduces wasted
   work for doomed offers; it cannot rescue their availability alone.
2. Compare a high-watermark policy against the fixed four-rotation
   policy. Start a ready merge before the hard part limit, maintain
   bounded headroom, and count every conflict, blocked publication,
   deferred merge and refused backup. Do not alter the latency limits.
   Measure separately when merges overlap receipt traffic, backup
   preparation, and reclaim; the current aggregate p99 does not
   identify the dominant subphase.
3. Measure retained-archive bytes under an explicit retention policy.
   Use isolated retired snapshots first, and keep a restore lease for
   pinned archives. Root-name reclaim is not retained archive expiry,
   and APFS per-file allocation sums do not count unique extents.

Advance a candidate only after matched serving and recovery checks at
the full offered rates and an untouched replication. Keep timed
process recovery distinct from graceful Open.
