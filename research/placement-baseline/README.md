# Placement recovery research checkpoint

This checkpoint is an isolated EventFramed lab baseline: bounded
four-way compaction at the 20-image cap, one verified empty-template
handoff across restart, and the prior proved-rollback Recall replay.
It does not change the daemon or plugin on `main`, enable a serving
default, or qualify production readiness.

## Evidence

- Fixed offers: 96 Capture requests at 40/s and 400 historical Recall
  requests at 100/s around a real supervised Unix-socket restart.
  The same 100 ms deadline applies from the original offer. Joint
  pass requires 96/96 on-time Captures, at least 396/400 on-time Recalls,
  exact recovery and catch-up to eight or fewer referenced images.
- Two serial replications of four-way versus bounded two-way: **3/4**
  ordinary four-way blocks met both gates; **0/2** race-instrumented
  blocks did. Ordinary measured compact-phase time was 261-278 ms
  versus 592-625 ms. Do not infer capacity from successful-only latency.
- Warm handoff versus lazy template: both ordinary pairs passed in both
  arms. The third Capture fell from 53-61 ms to 7-10 ms in the handoff
  arm. Exit-to-ready was 30-33 ms versus 31-40 ms, without a new readiness
  dependency. The race handoff met Recall (396/400), but only 50/96
  Captures were on time. This is a descriptive local comparison, not a
  narrow statistical non-inferiority claim.
- Four-way process-death tests: both the eight- and sixteen-row shapes
  passed before, mid-transaction, and after manifest commit, in ordinary
  and race builds. No partial relocation survived; exact duplicates,
  historical membership, and durable receipt preservation were checked.
  This is not a power-loss claim.

`evidence/` contains compressed synthetic Go test logs. They carry
fixture labels and measurements only, not production data or private
conversation records. Race instrumentation is a separate stress
screen; the absence of race warnings does not imply the deadline gate.

## Replay

From this branch on macOS with Go 1.25.7 or newer, Git, Node and Bash:

```bash
out="$(mktemp -d)"
bash research/placement-baseline/replay.sh "$out"
```

The script downloads a pinned dependency if it is not already cached.
Set `GOPROXY=off GOSUMDB=off` for an offline replay with prepopulated
dependencies. An optional second argument limits the replay to
`benchmark`, `crash8`, or `crash16`. The fixture uses only private
temporary stores, local Unix sockets and synthetic inputs. Temporary
build files are cleaned up; reports remain in the output directory.

`lab.patch` is the flattened, exact harness from local checkpoint
`fcd9c872`. It applies to public EventFramed commit `86bc7d25` and
LibraVDB `v1.6.13`. Crash patches replace the benchmark overlay with
the frozen eight- and sixteen-row harnesses. These source packages
intentionally do not require any private Git history or checkouts.
LibraVDB changes are lab-only and provided under Apache 2.0; see
`LICENSE-LibraVDB` and `NOTICE-LibraVDB`. EventFramed uses the root
`LICENSE`.
