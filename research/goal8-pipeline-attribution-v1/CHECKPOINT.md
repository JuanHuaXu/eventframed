# Placement and resumed-load research checkpoint

This checkpoint publishes selected synthetic results and the overlays needed to
reconstruct them. It does not change EventFramed's serving defaults or merge
any experimental storage code into the daemon.

- [Single-wave lab reference](../goal8-idle-ragged-v1/RESULTS.md): during
  staged recovery, the bounded idle merge met the joint gate in four of four
  runs, versus one of four controls.
- [Resumed-load test](../goal8-resumed-load-v1/RESULTS.md): a second wave
  on the same store exposed Capture deadline misses under race instrumentation.
- [One-slot pipeline test](../goal8-seal-pipeline-v1/RESULTS.md): moved work
  off the serial seal path, but did not restore the resumed Capture gate.
- [Matched attribution](RESULTS.md): measured higher publication-lock waits
  and reclaim cost with the pipeline, despite lower pin backoff.

To rerun the matched attribution, use a checkout of this branch, Bash, Node,
a Go toolchain with race support, and an already populated module cache
(including LibraVDB v1.6.13). The runner creates a private build cache and
does not download dependencies or use production data:

```sh
out=$(mktemp -d)
bash research/goal8-pipeline-attribution-v1/run.sh "$out"
```

The runner emits raw ordinary and race logs plus separate serving and
attribution scores. Deadline counts may vary across runs; the committed
scores describe the recorded experiment, not a performance guarantee.
