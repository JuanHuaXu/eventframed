# Flat crossover and packed-target check

Compare fresh 640 and 960-event stores, one ready and one delayed
paired tape each in both ordinary and race builds. Keep synchronous
transactions, 40 Capture/s, 100 Recall/s, 96 audit offers, the exact
common audit anchor, 60 ms head lease, and original deadlines.

Use eight synthetic queries with a known target event specified before
the run. Count target inclusion in the packed response per original
offer including refusals, and compare ordered packet ID digests on
paired successes. Preserve exact cosine rank-score probes after reopen.
On each ready wave require 96/96 timely audits, 40/40 timely Captures
and >=99/100 timely Recalls. On shifted tapes keep the same gate visible
and compare absolute audit gain and head recovery separately; do not
promote from a causal upper bound alone. Keep the paired 3 ms p95
serving guard and require no target loss relative to HNSW.
