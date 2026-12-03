# Exact Flat versus HNSW with mixed Capture, Recall, and audits

Fresh newly created stores only. Pair 128 and 320 preloaded events
under fixed HNSW and exact Flat (two paired waves per size and build).
Use four audit phase offsets, 2, -29, 8, 15 ms. Keep corpus, dimensions,
capture payload, journal anchor, cutoff, and synchronous transaction
policy the same. Offer 40 Captures/s, 100 Recalls/s, 96 ready audits
with FIFO and original 20/100 ms deadlines. No production migration.

Price pre-engine time per Capture, end-to-end serving p95 and counts,
audit timeliness, and reopen time (not first acknowledgment). After
reopen run 12 historical and 12 live probes; independently rank the
durable available vectors with float64 cosine. Unique returned IDs
must be eligible; compare score at each rank with tolerance 2e-6 so
ties do not count as errors. This is not a semantic usefulness or
large-corpus test.

Component target: at least 25% lower pre-engine time per Capture,
all 24 exact Flat probes, no greater than 3 ms serving p95 harm on
either route, and no eventual-application loss. Joint gate additionally
requires 96/96 timely audits, 40/40 Captures and at least 99/100 Recalls
within their deadline, exact probes and no paired audit regression.
Require all ordinary pairs to pass before considering a baseline
move; race is diagnostic. Preserve reopen, exact replay, eligibility
and authenticated disposition checks.
