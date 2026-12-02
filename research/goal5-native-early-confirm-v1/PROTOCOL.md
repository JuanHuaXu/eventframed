# Fresh early-guard confirmation and preload isolation

Compare no early guard, an identical ID preload with no guard or
publication hint retained, and the complete reject-only guard.
Trace the actual startup span and IDs read from the persistent
journal. All arms share the same full audit, retry, suffix,
batched-commit and sealed-verification configuration. The
preload-only arm isolates a startup cost, not a shipping feature.
No code runs ahead of readiness. Existing duplicate, stale, and
cutoff authority is unchanged.

Use three new matched schedules (3109, 3121, 3137), rotating arm
order, ordinary and race, with 160 resumed Captures at 40/s and
800 Recalls at 200/s, half live. Keep startup, endpoint, p99,
audit, journal and recovery gates unchanged. Measure the preload
directly; parent-observed first ACK differences have other causes
and are not an estimator of the preload span. Compare full guard
with no guard for promotion and report both other contrasts
descriptively. No utility, deployment or power-loss claim.
