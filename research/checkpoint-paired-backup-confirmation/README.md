# Research checkpoint: paired backup and receipt handoff

This checkpoint extends the [journal isolation and paired recovery checkpoint](../checkpoint-serving-recovery-2026-12-03/README.md).
It preserves research overlays, synthetic replays, scorers, and rejected variants.
No shipped source, default, or serving baseline changed.

| Study | Result and limit |
| --- | --- |
| [APFS clone](../goal8-sidecar-clone-v1/RESULTS.md), [quiet lane](../goal8-sidecar-seal-lane-v1/RESULTS.md), [repeated offers](../goal8-sidecar-sustained-sealing-v1/RESULTS.md) | A short clone fence did not imply foreground tail isolation. |
| [Seal attribution](../goal8-sidecar-phase-isolation-v1/RESULTS.md), [checksum I/O](../goal8-sidecar-hash-io-v1/RESULTS.md) | Sealing and resource contention were measured separately; these are diagnostic replays. |
| [Journal generations](../goal8-journal-generations-v1/RESULTS.md), [durable handoff](../goal8-journal-offlock-v1/RESULTS.md), [paired load](../goal8-generation-paired-load-v1/RESULTS.md) | Directed recovery controls passed within their tested scope; this does not establish power-loss durability. |
| [Proof staging](../goal8-generation-proof-stage-v1/RESULTS.md), [pair fences](../goal8-paired-fence-admission-v1/RESULTS.md), [fair admission](../goal8-fair-paired-admission-v1/RESULTS.md) | Staging restored more offered pairs; admission changes did not consistently clear the serving guard. |
| [Final authority](../goal8-final-authority-offlock-v1/RESULTS.md), [initial authority](../goal8-initial-authority-offlock-v1/RESULTS.md), [fresh confirmation](../goal8-receipt-fresh-confirm-v1/RESULTS.md) | Moving durable publication outside the receipt mutex preserved tested recovery. On fresh seeds, the candidate restored 24/24 pairs but passed the complete gate only in both clustered profiles (2/4 overall). |

Run `node research/goal8-receipt-fresh-confirm-v1/score.mjs` to regenerate
the fresh summary directly from the archived logs. For a new replay, check out
this checkpoint and run
`sh research/goal8-receipt-fresh-confirm-v1/run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY "$(pwd)"`
on Darwin/APFS. Runners use the checked-out revision for the dependent
overlays and pin the earlier published checkpoint for the base harness.
The replay requires the Go and Node toolchains and the pinned Go dependencies.
Process-death controls are not power-loss tests, and in-process handler
latency is not end-to-end OpenClaw or production latency.
