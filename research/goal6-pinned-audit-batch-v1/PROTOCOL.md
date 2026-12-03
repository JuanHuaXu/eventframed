# Pinned audit batches alongside active native writers

Test the pinned LibraVDB v1.6.13 storage implementation in a
disposable database, with two collections and no network.
One commit sequence number is assigned to each admitted audit
batch; every read in it targets that same commit. Comparison:

- Separate: enumerate historical native rows per projection.
- Exact: enumerate per unique (collection, cutoff, vector, limit).
- Owned: enumerate once per referenced collection under the native
  pin, release it, then score against owned immutable row copies.

All modes use identical bounded historical ranking and emit only
their requested projection. Tenant authorization and durable audit
custody are outside this prototype. A lease is not permission to
use stale evidence for an unpinned decision. Bound audit plans at
12 projections, top 8, and 192 rows per collection. Reject motion
between incompatible plans, cancellation, bad metadata, and
overflow without publishing a partial batch. Do not wait to fill
a batch in any mode: the fixture supplies already-ready jobs.

Compare open-loop schedules with 40 corpus writes per second,
100 live native search reads per second, and 12 audit batch
offers per second. Vary low and high exact-request duplication
in the ready audit work. Use two ordinary seed blocks per
shape and one targeted race block. Record foreground p99,
late or failed offers, audit deadline (20 ms), and exact native
historical scans, pin occupancy and batch latency. Match all
historical outputs to an independently reconstructed committed
ledger, including inserts, deletes, collection and cutoff.
Equal results are necessary for comparison. Promotion would
also require all foreground offers within 100 ms, all audit offers
timely, and no foreground p99 degradation beyond 5% in any
ordinary block. Do not treat race timing as production latency.

This is a native storage screen using synthetic offers, not the
HTTP daemon, production audit overlap, durable queue recovery,
or a change to Anti-Pigeon split authority.
