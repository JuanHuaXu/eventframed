# Anti-Pigeon follow-up: provenance, renewal, and durable booking

This checkpoint extends the December 2 research branch. It includes synthetic
data, offline scripts, and lab-only Go overlays. The shipped daemon, its
configuration, and the serving and accuracy baselines are unchanged.

| Study | What held up | What remains open |
| --- | --- | --- |
| [Child refit](../goal3-origin-child-v1/RESULTS.md) and [timing](../goal3-split-timing-value-v1/RESULTS.md) | Earlier delivery can advance split authorization | Child refitting did not rescue late authorization; faster delivery alone did not reliably clear the forecast gate |
| [Expiry](../goal3-split-expiry-v1/RESULTS.md) and [renewal](../goal3-split-renewal-v1/RESULTS.md) | Expiry reduced stale contrast harm; fresh receipts could restore limited contrast | Expiry also lost persistent gains; renewals bought little downstream Brier gain |
| [Lineage](../goal3-renewal-lineage-v1/RESULTS.md) and [acquisition](../goal3-lineage-acquisition-v1/RESULTS.md) | Repeated evidence can inflate apparent power; deduplicating roots avoids the observed inflation | Distinct root IDs alone do not establish independence, and paid provenance lookup can erase its benefit |
| [Signed manifests](../goal3-signed-lineage-cost-v1/RESULTS.md), [refresh](../goal3-lineage-refresh-v1/RESULTS.md), and [durability](../goal3-lineage-durable-v1/RESULTS.md) | Reused snapshots amortize local verification; exact generation fencing and atomic booking passed the tested cuts | Remote sourcing, actual scope reuse, verifier completion, and power-loss durability were not measured |
| [Arrival queue](../goal3-lineage-booking-queue-v1/RESULTS.md) | Ready-only batching met the ordinary booking diagnostic for every offer | Most race-build burst and pressure offers missed the deadline; foreground coexistence remains untested |

The booking runner archives the published daemon revision and overlays
test-only code in an isolated temporary directory. The archived wave logs
can also be rescored without running the benchmark:

```sh
d=research/goal3-lineage-booking-queue-v1
node "$d/score.mjs" "$d" | cmp - "$d/summary.json"
```

The 2 ms cutoff is a local booking diagnostic, not a Capture or Recall
target. These studies used no private sessions, production traffic, or
provider calls. Synthetic fixture keys are not enrolled credentials.
