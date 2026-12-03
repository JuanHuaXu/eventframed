# Deadline misses span storage visibility and acknowledgment

Every traced immutable result's publication unlock matched its
first readable commit LSN after reopening. The largest ordinary
unlock bracket was 0.218 ms. Lookup and durable acknowledgment are
separate; API return is not assumed to mark the read boundary.

| Ordinary regime / schedule | Untraced misses | Traced misses | Storage not visible | Read on time, ack late | No timely successful lookup | Unresolved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Stable / fixed | 6 | 4 | 0 | 2 | 0 | 2 |
| Stable / forecast | 5 | 0 | 0 | 0 | 0 | 0 |
| Delayed / fixed | 23 | 15 | 3 | 4 | 2 | 6 |
| Delayed / forecast | 26 | 30 | 21 | 2 | 0 | 7 |
| Total | 60 | 49 | 24 | 8 | 2 | 15 |

Each row offered 229 marked results per probe mode. In 24 traced
misses, even an instantaneous reader could not obtain the row by
the deadline. In eight, the lookup already succeeded on time.
The two confirmed lookup misses with a readable row had only
0.18 and 1.09 ms of visibility headroom. Neither is proof a
different check could finish in time. The 15 unresolved misses
include lookups that straddled the deadline.

Matched traced/plain Recall p99 ratios ranged from 0.18x to 3.60x;
publication p95 ratios ranged from 0.19x to 2.96x. The paired traces
do not establish a consistent overhead effect or non-inferiority.
The class counts describe the traced runs, not counterfactuals
for another schedule or a policy comparison. Moving checks may
itself change contention.

Across ordinary and race runs all 8,200 Recalls met 100 ms, every
foreground receipt and all 2,280 expected results survived reopening,
and all 480 admitted audits drained. No incorrect acknowledgment
was observed. Directed scorer tests cover inclusive deadlines and
lookup spans. No baseline change.

**Decision:** keep the visibility and acknowledgment witnesses.
Retire pure polling retuning as the next deadline rescue on these
tapes. First qualify combined publication and sink service under
independent arrivals. A cheaper observer cannot read an unavailable
result, and an earlier probe alone does not establish timely custody.

Verify with `node --test classify.test.mjs` and `node score.mjs`.
Use `sh run.sh FRESH_OUTPUT_DIR EVENTFRAMED_REPO` to rerun. Both
modes use a copied pinned LibraVDB module; the untraced mode disables
in-memory recording. No shared dependency or production setting changed.
