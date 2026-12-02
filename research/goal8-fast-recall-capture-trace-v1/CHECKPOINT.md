# Faster Recall and resumed Capture research checkpoint

This checkpoint adds isolated overlays, synthetic benchmark logs, scorers and
negative results. It does not change daemon source, the shipping baseline or
production configuration. The prior single-wave lab reference remains scoped
to that fixture.

- [Required ragged compaction](../goal8-required-ragged-v1/RESULTS.md) avoids
  stopping ordinary placement at the cap when a bounded merge is available.
- [Verified cutoff pruning](../goal8-image-cutoff-v1/RESULTS.md) reduces
  historical Recall work, with full search when proof is missing.
- [Rank before hydration](../goal8-rank-hydrate-v1/RESULTS.md) lowers live
  Recall p99 and improves timely Capture in matched race-instrumented blocks.
- [Per-offer attribution](RESULTS.md) finds remaining Capture misses dominated
  by capacity and admission waits. A free slot at the next check does not
  imply that reaching that check was immediate.
- Negative and partial results include [more headroom](../goal8-twelve-slot-headroom-v1/RESULTS.md),
  [eager receipt notifications](../goal8-capture-bind-notify-v1/RESULTS.md),
  and [deferring lookahead](../goal8-retire-first-v1/RESULTS.md).

From a checkout of this branch, with Bash, Node, a race-capable Go toolchain
and a populated module cache including LibraVDB v1.6.13, run:

```sh
out=$(mktemp -d)
bash research/goal8-fast-recall-capture-trace-v1/run.sh "$out"
```

The runner reconstructs a pinned daemon in scratch space, installs overlays
and tests there, and uses an isolated build cache with module downloads
disabled. It emits ordinary and race traces and scores. Counts are specific
to the recorded synthetic workloads; the snapshots are not production SLOs.
