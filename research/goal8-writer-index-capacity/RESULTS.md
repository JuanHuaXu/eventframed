# Prepared Flat writes pass the concentrated capacity fixture

Both arms used the same bounded writer admission and offered
360 alternating captures/deletes at 30/s.

| Index | Capture / delete p99 | Completed / 360 | Busy | Late completions | Top-10 anchors |
|---|---|---:|---:|---:|---:|
| HNSW | 118.90 / 102.47 ms | 116 | 244 | 23 | 35 / 36 |
| Flat | 9.71 / 8.96 ms | 360 | 0 | 0 | 35 / 36 |

Neither arm latched or timed out. Both passed sampled post-reopen
durability. In HNSW, all 116 traced writer holds contained an
index-rebuild span accounting for at least half the hold. The
longest rebuild was 113.18 ms. Flat had no writer hold above the
10 ms probe floor and no rebuild, delta, or WAL sync span above
the 20 ms phase floor. This is direct evidence of the rebuild
bottleneck in this fixture, not of zero Flat work.

Both arms ranked their 35 hits first, but missed different anchors
(HNSW 6, Flat 3, zero-based). Corpus differences after the writes
and the synthetic test scope rule out a claim of equivalent retrieval.
Two backend tests for prepared delta publication and touched-only
state loading passed three times under the race detector, using the
daemon module's dependency graph.

No default change. Keep Flat as a write-heavy shard candidate.
Before selecting it, test real retrieval quality, mixed serving
with audits, larger corpus size and replay/crash recovery. HNSW
would need prepared mutations or another approach that avoids
rebuilding the full index on each transactional write.

[Protocol](PROTOCOL.md), [verifier](verify.mjs),
[backend timers](index-phases.patch), [raw data](runs.jsonl).
