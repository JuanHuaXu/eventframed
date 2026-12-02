# Goal 8: Measure cutoff relevance of pinned append copies

Use the two-wave, eight-row process-death fixture and the same staged
startup and idle fallback in all arms. Keep the old reclaim polling and
deletion policy. Compare historical-only Recall with mixed Recall (25%
live cutoff, 75% frozen historical probes), mirrored A/B/B/A in both
ordinary and race builds. Both use 96 jittered Captures at 40/sec and
400 Recalls at 100/sec per wave, with background audits.

At view construction, read availability timestamps from committed
append intents. At routing, count append rows present and no newer than
the request's cutoff, without changing any pin. Historical responses have
an independent exact answer. Live reads must preserve tenant, ID
uniqueness, cutoff, a durable receipt, and match old content or the
known new Capture corpus; require actual new results as a positive
control. This does not assert exact live top-K against a frozen oracle.

For each pinned pair refusal in the Capture window, sample active
retired-view readers for the first blocked row after dropping the owner
mutex. Report too-new-only observations, at least one eligible reader,
and other/ambiguous observations. This state can change between refusal
and sampling. It is not causally synchronized with the owner, cannot
authorize earlier deletion, and is not evidence that all recall paths
have equivalent cutoff semantics. Audit jobs are not counted as active
Recall readers. Tracing adds a bounded append-intent read and additional
timing/logging; serving counts are diagnostic, not latency promotion data.

Replay with `bash run.sh /existing/output` and cached dependencies.
No change to production or lease ownership.
