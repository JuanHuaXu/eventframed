# Transactional Flat on the capture-heavy tenant

Compare native HNSW and exact Flat on fresh matched stores,
with and without one in-load native checkpoint. Change only
the index of the capture-heavy collection. Leave HNSW in
the eight-event historical collection and other collections.
Use the same 24-second 40 Capture/s, 100 Recall/s and 12
historical read/s schedules, 40 rotations, coherent graph
reads, uncapped generation journal, group Capture and
eight-slot wake. Reverse arm order in the second repetition.

Make the 960 captured frames heterogeneous using deterministic
public fixture text and staggered availability. Keep all
offers and replay payloads fixed across arms. One in four
captures is unavailable at the earlier oracle cutoff. Before
killing and after the first new durable Capture, run the same
24 native retrieval probes outside the serving/restart clocks:
12 queries at each of two cutoffs, top 20 against independently
scored cosine on the stored vectors. Score ties by equivalence
of ordered cosine, not arbitrary ID order. Reject unknown,
cross-scope, duplicate, or future return values. Verify equal
capture-corpus digests across cuts and arms, persistent index
type, positive vector diversity, and all 24 exact results
before and after each Flat trial. Approximate HNSW may differ;
report the actual quality and do not silently equate rank lists.
The timed historical RPCs are not throughput measurements on
the 960-row collection, and these probes are not agent utility.

Use the first-write stage trace only in the replacement daemon,
identically in all arms. Keep parent reap-to-durable-ACK,
normal Capture and Recall at 100 ms, and historical reads at
20 ms. Compare Flat to HNSW within the same checkpoint policy.
Paired non-harm requires no additional foreground misses and
no greater than 5% p99 increase, checkpoint under 100 ms and
95% of matched one-second audit completions with all nominations
counted. An absolute restart pass is a component win if other
gates fail. Record fallback construction, durable WAL and
native corpus-open time separately. Preserve exact replay of
all 960 scheduled Captures and 2,690 journals per wave.
Do not change deployment, migrate existing stores, or call a provider.
