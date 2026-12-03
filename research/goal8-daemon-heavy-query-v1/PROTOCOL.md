# Flat under mixed reads and writes to the loaded tenant

Use fresh HNSW and Flat stores, with 320 or 960 captures prefilled
in the queried tenant. During each matched 24-second wave add
960 Captures, 2,400 ordinary Recalls, 288 historical reads and 40
journal rotations. Preserve the original offer clocks, ordinary
generation journal, grouped Capture, coherent graph pair and
eight-slot worker. Use the two starting sizes in opposite arm
order in the second repetition. No native checkpoint is
published. Startup probes are on identically in all arms.

Both timed query lanes target the capture-heavy tenant. Ordinary
queries use a cutoff that admits new writes as they commit.
Historical queries use an older, fixed cutoff excluding every
timed write and one quarter of the prefill. Repeat a fixed bank
of query aliases with unique session IDs for receipt accounting.
Require tenant and cutoff validity in every returned packet.
Count refused snapshot attempts as deadline misses against the
original offer, even if they return quickly. A longer transport
timeout in the test harness does not extend any serving deadline.

Outside timed work, compare native top-20 against independently
scored cosine before and after restart at both fixed cuts.
Require the same digest of all eligible fixture events and
vectors in the same-size arms. Flat must match every ordered
cosine sequence; sub-threshold ties may return different IDs.
Run a cutoff-visible backfill and retirement control afterward.
Do not infer actual user relevance from the fixtures.

Report p99 and refusal/miss counts for both query lanes,
Capture (100 ms), historical reads (20 ms) and reap-to-first
durable Capture (100 ms). Verify persisted Capture replays and
all returned journal receipts. Compare audit completions by
both actual nominations and returned Recalls, because the
uncertainty threshold can yield a different nomination rate.
For matched Flat/HNSW cells require no extra foreground misses,
no p99 growth over 5%, at least 95% of timely worker completions,
and exact Flat oracle results. Retain any failed or incomplete
conditions; this does not certify production, external providers
or a migration of existing indexes.
