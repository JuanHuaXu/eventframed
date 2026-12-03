# Exact evidence reuse over embedded LibraVDB

Call the pinned EventFramed embedded Search implementation on a
new synthetic, disk-backed LibraVDB store, close it, then reopen it
for immutable reads. No listeners, production files, or providers.
Use two frozen corpus sizes per tenant and two seeds each. At each
size compare 48 projections per batch with no duplicates, two
projections per exact request, and four projections per request.
Include two tenants, two availability cutoffs, and multiple search
limits. Some vectors are shared intentionally across these differing
scopes. Requests and public synthetic rows are deterministic.

An exact read groups by tenant, snapshot, cutoff, result limit,
and full float32 bits, within one bound store handle only. Never
reuse results across batches, stores, or snapshot motion. A result
projection does not create independent evidence or authorize a
causal split. Fault-injected motion, errors, cancellation, tenant
mistakes, unavailable rows and unknown projections must fail
closed before publishing any output. The frozen fixture is not a
proof of transactional isolation during live writes.

Use identical query and projection order for independent vs
grouped reads. Compare every projected row with the true native
read baseline. Record exact search invocations, query latency
including fan-out and fences, and native Search time. Alternate
arm first across seven fresh timed repetitions per fixture and
workload, with an unmeasured warm pass. No-duplicate traffic is an
overhead control. An end-to-end timing win requires at least 10%
median batch latency improvement in every two/four-fold duplicate
fixture; keep a no-duplicate fast bypass if its overhead is more
than 5%. Report correctness and cost independently. This is an
offline read component screen, not concurrent Capture/Recall,
agent utility, or serving qualification.
