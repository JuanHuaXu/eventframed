# Eventframed audited serving research

This is a curated research snapshot, not a release or a change to
Eventframed's runtime defaults. These runs use synthetic data and an
isolated local daemon. No production sessions or provider inputs were used.

1. [Two-slot audited serving](../goal8-two-slot-user-replay-v4/RESULTS.md):
   223 late responses and three harness rejects on 21,600 offers.
2. [Named writer timing](../goal8-named-writer-repeat-v1/RESULTS.md):
   sampled outer-lock waits nearly all overlapped deletes or captures
   before receipt. The timing does not establish request-level causation.
3. [Transaction subphases](../goal8-two-slot-tx-subphase-v1/RESULTS.md):
   index rebuild accounted for 77-90% of four observed off-checkpoint
   delete commits lasting over 50 ms.
4. [Async overlay port](../goal8-audited-async-overlay-v1/RESULTS.md):
   tests the earlier bounded overlay in the sustained audits-on fixture.

The raw traces, corresponding verifier outputs, and research patches
are alongside the results. Recompute the principal archived comparisons
from the repository root with Node.js:

```sh
a=research/audited-serving
p=research/goal8-journal-partitions-v1
w=research/goal8-named-writer-v1
t=research/goal8-two-slot-tx-subphase-v1

node "$a/verify-partition.mjs" --partitioned-journal \
  "$(cat "$p/daemon.sha256")" research/goal8-two-slot-user-replay-v4/run.json.gz "$p/run-4.json.gz"
node "$a/verify-subphase.mjs" --named-writer \
  "$(cat "$w/daemon.sha256"),$(cat "$t/daemon.sha256")" \
  "$w/probe-0.json.gz" "$t/probe-1.json.gz"
node --test "$t/analyze.test.mjs"
```

This branch includes the materials needed to verify these archived
metrics. Rebuilding and rerunning the lab fixtures also requires the
pinned application and backend source copies listed in the protocols.
