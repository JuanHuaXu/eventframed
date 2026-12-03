# Attribute fixed-cutoff deadlines under mixed daemon load

Use the 960-prefill, same-tenant Flat fixture at 40 Capture/s,
100 live Recall/s, 12 fixed-cutoff reads/s and 40 rotations.
Cross scheduled native publication with historical-request
tracing. Reverse the four arm orders on the second schedule.
Keep live requests untraced and count all refusals as misses.
This changes instrumentation only; preserve receipt replay,
cutoff exclusion, retirement and native oracle controls.

Compare traced/untraced within each checkpoint policy, with
at most 5% increase in any foreground p99 and no additional
deadline misses per lane. Report trace perturbation even if
the phases look explanatory. For traced historical reads,
report base, on-time and late strata plus the 12 slowest
original offers in each wave. Internal timings must reconcile
within their parent intervals; nested intervals are not added.
Separate Store entry fence wait, collection/size lookup,
native query calls, future-filter decode, model/ranking,
journal fence and commit, pack, and client-side remainder.
Native query-call wall time can include dependency locks.
Count search expansions rather than treating every native
query as a repeated scan. Phase shares are descriptive.
