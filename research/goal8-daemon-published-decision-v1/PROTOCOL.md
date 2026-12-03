# Published decision binding crossed with cut-specific receipts

Use four arms (stock, cut receipt, published decision, combined) on each
of two new schedule seeds with aligned and shifted traffic. Both clocks
use 24 seconds at 40 Captures/s, 100 live Recalls/s and 12 historical
reads/s, 960 prefilled rows, scheduled checkpoint publication, journal
rotation and background audits. Hold the attested native view, repeated
and distinct query mix, and durable acknowledgment requirements fixed.

Bind one immutable token with the active pinned root identity and current
graph/snapshot; publish after durable Capture and revoke before incompatible
mutations. On cold enrollment attest the runtime snapshot against disk.
Refuse an unverified scoped read until reopen. Preserve the ordinary
decision path as a fallback, and the normal receipt guard in the
published-decision-only arm. Never reuse an old evidence epoch.

Before timing, test a warm read with the global writer held, future-only
epoch advancement, revocation around a backfill held across a scan lease,
semantic-policy revocation, and durable commit followed by loss of its
acknowledgment. Require repeated native oracle, reopened receipts and exact
Capture checks in all timed arms. Count real published binds and successful
cut receipts separately; require each enabled path on at least 95% of its
applicable requests. The independent race control is not a serving run.

Use the existing relative guard: at least 5% better historical p99 without
added misses, other p99s within 5% and no added misses, at least 95% timely
audits retained with no failures, and no more than 5% slower restart.
Report absolute serving and restart gates separately. Compare all arms
with stock within each matched set and report the factorial interaction
without adding benefits across runs. Paired archives remain out of scope.

As an exploratory readout added after the aligned matrix, compare the
first three historical offer IDs to the three slowest offers per wave.
Report p99 on the remaining 285 offers descriptively. Keep full-offer
scores and gates unchanged; this readout is not a warmup allowance.
