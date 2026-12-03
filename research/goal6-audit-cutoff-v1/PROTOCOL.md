# Fixed-cutoff witness for actual queued audits

The real background worker currently requires exact global snapshot
equality. Prior versioned-read-set and as-of studies showed that useful
work can survive broad invalidation, but also exposed admission loss
and serving regressions. Transfer the existing durable Recall
journal's narrow future-ingest predicate to the actual worker on the
configured daemon route; do not treat this as a new proof for live
frontiers or learned model state.

Both arms use the existing no-backup Unix-socket fixture, no request
trace, and the same diagnostic 50 ms worker cadence. Reuse the
24-second schedule at 40 Capture/s, 100 Recall/s, 12 historical
reads/s and 40 rotations, with reverse arm order on the second
repetition. Captures are in a separate tenant and become available
strictly after the historical cutoff. This is a targeted, favorable
workload, not a random sample of current and backfilled traffic.

The candidate uses the store's bounded append history under its
committed snapshot lock at preflight and postflight. It admits only
fully accounted versions with the matching evidence epoch delta and
unchanged policy, contract, graph, posterior, residual, abstraction,
and agency versions. Missing history, a missing witness capability,
and cutoff-visible changes do not widen the exact-snapshot policy.
The original tenant, IDs, as-of time, perturbations, evidence,
cache namespace, and nomination snapshot remain authoritative.
Proposal outputs cannot publish graph or learned parameters.
No Recall hot-path edits, worker scheduling policy or production
defaults change. The extra witness scan is bounded by 4,096 versions
and runs only during background execution, under the existing read fence.

Controls require full response parity under disjoint and same-tenant
future inserts both before work and after hydration. Same-tenant
at-cutoff and earlier inserts plus deletion are rejected on both
sides of hydration. Test in both memory and embedded stores with
the race detector; no race timing enters the serving screen.

Compare exact Capture replay and durable historical journal recovery,
worker completions by age (including <=1 second), drops, stale verdicts,
ending backlog, and foreground deadlines from the unchanged offer
times. Report freshness over all nominations including drops and
deduplicated nominations, not only dispatched jobs. Historical audit
reads are a separate serving operation. The component screen requires
strictly more <=1-second completions in each paired wave, zero worker
errors, no additional Capture, Recall or historical audit deadline
misses, and no p99 increase above 5% for each operation. No full
promotion unless the existing absolute serving and restart gates also
hold; a fast completion is not evidence that the result improves
retrieval. No live agent/provider call, production changes, or idle
drain in the serving sample.
