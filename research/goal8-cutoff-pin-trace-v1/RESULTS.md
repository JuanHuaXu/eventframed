# Goal 8: Historical cutoffs often do not need the pinned row

This was diagnostic only. Every view took the original lease and
every delete was subject to the same pin check. Both workloads ran
after an eight-row process-death restart, with two waves and audits.

| Wave-two race arm | Pin refusals observed | Only readers older than the row | At least one eligible reader | Other or unresolved |
| --- | ---: | ---: | ---: | ---: |
| Historical only, first | 128 | 117 | 0 | 11 |
| Historical only, second | 129 | 115 | 0 | 14 |
| Mixed cutoff, first | 141 | 50 | 82 | 9 |
| Mixed cutoff, second | 180 | 51 | 122 | 7 |

These are snapshots of retired-route holders for the first blocked
row, sampled just after refusal. They are neither synchronized to
the owner check nor an estimate of the number of deletions that
could disappear from the critical path. Eligible means visible by
time, not proven necessary for the result. The category called
"only" excludes an observed current route or idle holder.

In the resumed race wave, 247-281 historical-only Recall routes
included append rows, but all of those rows were newer than the
requests' cutoffs. In the mixed arms, 66-67 observed live routes
could see append rows. Every one of the 100 live requests per
wave and arm returned a new-corpus result, including some from
sealed images; this is not an exact live top-K claim. All historical
Recall comparisons were exact. The ordinary mixed arms showed
the same distinction (10 and 15 eligible-reader refusals out of
23 and 32).

All ordinary Capture and Recall gates passed. All resumed race
Recalls were timely; resumed race Capture remained at 58-66/96
across arms. Audit, replay and previous guard checks passed with
no race report. The trace added measurement work and changed the
mixed workload's query mix; do not interpret timing differences
between histories as a lease-policy effect.

**Decision: no baseline change.** Test early release of append-only
pins for retired views when all active readers' exact cutoffs
precede the earliest available append row. Preserve sealed image
leases, runtime lifetime and audit dependencies; do not shorten
a lease for equal/unknown cutoffs or a current route. Compare
both workloads against the original lease and force a mixed
positive control that stays pinned across publication. Verify that
background audit jobs cannot query the released append source
at a different cutoff before enabling the candidate.
