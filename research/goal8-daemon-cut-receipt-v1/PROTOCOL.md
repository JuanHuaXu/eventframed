# Cut-specific receipt exclusion after pinned historical Recall

Cross ordinary versus cut-specific receipt exclusion with aligned and shifted
clocks at the attested pinned Flat view. Both policies run without probes on
two new schedule seeds, 960 prefill rows, 40 Captures/s, 100 live Recalls/s,
12 historical reads/s, scheduled checkpointing, rotation and background audits.
Retain the repeated/distinct query mix and existing serving and restart gates.

Enroll one exact tenant and cutoff only after building the pinned view under
the store's fences. The applicable receipt holds a distinct cut read guard
through the same synchronous sidecar commit. Capture with availability
strictly after the cutoff leaves that guard alone and publishes its verified
runtime version after the durable source commit. Backfill, retirement and
semantic mutations take the exclusive cut guard and revoke authority before
mutation. Unsupported paths use the original receipt lock and witness check.
Unverified Capture commits disable the special route until reopen. No early
acknowledgment, no change to live Recall admission, and no evidence-epoch
reuse in decision binding.
The candidate rejects paired archive requests in this lab; its scope is
journal-only rotation and native checkpoint/reopen.

In a separate race build, prove actual receipt commit while the global writer
is held, serialization of backfill with an active cut reader, future-only
Capture progress, rejection of a stale witness, modeled unverified-state
refusal, and reopening the returned receipt. This is not a simulated disk
power failure. In the ordinary matrix require the fast guard to handle at
least 95% of returned historical receipts and retain the inherited cutoff,
oracle, restart, and exact replay controls.

Promote only if the historical p99 improves by at least 5% without added
misses in every pair, other serving p99 values remain within 5% with no extra
misses, at least 95% of timely audits are retained with no failed work, and
restart stays within 5%. Report the absolute gates separately. Do not pool
away any matched regression.
