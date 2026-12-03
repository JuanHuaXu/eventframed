# Qualify the index policy under searches of the larger tenant

Use the fresh Flat fixture as a recovery candidate only where
the measured collection size and lookup cost justify it.
The timed Recall and historical requests in this test target
the small historical collection; the 960-row collection was
searched for exact correctness outside those timing windows.
Do not use the results as a latency bound for heavy-tenant
lookup or as approval to migrate an existing HNSW index.

The next serving test should send a mixture of fresh and
fixed-cutoff queries to the loaded collection while captures
and bound journals continue. Preserve the exact high-score
oracle, introduce independent query templates and aliases,
and freeze a size/skew sweep before timing. Compare both
total latency and per-phase scan, packing, and journal time.
Measure the historical 20 ms misses even when Capture and
ordinary Recall pass. Add retired IDs and out-of-order
backfill as directed negative cases.

If Flat stops meeting the mixed-load budgets at larger
sizes, return to an on-disk transactional delta index with
audited abort and recovery, or scoped immutable indexes
with a provable merge of candidates. Never satisfy restart by
reading an incomplete index under the durable store's name.
