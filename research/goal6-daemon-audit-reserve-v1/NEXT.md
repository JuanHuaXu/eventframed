# Distinguish stable-cutoff capacity from live-cutoff usefulness

Earlier-cutoff eligibility is only a scheduling hint; the worker
still applies the same independent cutoff witness before and
after evaluation. An earlier cutoff can be invalidated by a
backfill, retirement, policy change, or missing history. Do not
relax those conditions to increase the completion count.

The heuristic currently uses a single enrolled lab tenant and
a monotone high-water mark of requested cutoffs. A caller can
influence that mark, so it is not suitable for production as
written. For multi-tenant testing, compare a trusted historical
intent from the contract with a bounded committed-cut classifier
that scopes high-water state to an authorized tenant and epoch.
Test adversarial or erroneous distant cutoffs and an initially
empty history lane. Freeze quotas before confirmation.

Run an independent replay with heterogeneous traffic, unaligned
audit bursts, and explicit backfill/deletion. Keep marked ordinary
and earlier cohorts and equal start/work budgets. If ordinary jobs
keep going stale, a separate candidate may cheaply preflight
expired work or re-nominate a new current job with its own identity.
Measure the validation cost and count the old job as a miss.
Do not relabel a refreshed result as completion of the original
audit, and do not treat faster synthetic proposals as evidence
of downstream learning utility.
