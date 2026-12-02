# Archive recovery and loaded handler research checkpoint

This research checkpoint contains scratch-only prototypes, controlled
synthetic workloads, scorers and measured failures. It does not change
the shipping daemon or baseline.

- [Seal and slot-release attribution](../goal8-worker-release-join-v1/RESULTS.md)
  and [single-sync private images](../goal8-private-single-sync-v1/RESULTS.md)
  identify a seal component win that did not by itself fix Capture.
- [Repeated archive reuse](../goal8-repeated-archive-v1/RESULTS.md)
  and [staged restart](../goal8-archive-staged-ready-v1/RESULTS.md)
  passed the named native harness fixture with verified cutoff pruning.
  [Deferred cleanup](../goal8-archive-deferred-v1/RESULTS.md) exercised
  idle progress and second-crash cuts.
- The [actual loaded handlers](../goal8-archive-handler-load-v1/RESULTS.md)
  did not reproduce the native harness serving pass. The
  [instrumented repeat](RESULTS.md) locates most late race Recalls in
  the offer queue and confirms audit starvation during the offer window.

From a checkout of the research branch with Bash, Node, a race-capable Go
toolchain, and a populated Go module cache including LibraVDB v1.6.13:

```sh
git fetch origin research/placement-baseline
out=$(mktemp -d)
bash research/goal8-archive-handler-profile-v1/run.sh "$out"
```

The runner reconstructs the pinned shipping source and lab patch in a
temporary directory, then uses an isolated Go build cache without module
downloads. To rescore the published run, decompress `ordinary.txt.gz`
and `race.txt.gz` from this directory into an output directory under
their original names and pass that directory to `node score.mjs`.
Compare the result with `score.jsonl`. Neither run measures socket-level
or production serving readiness.
