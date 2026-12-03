# A native checkpoint shortens dirty restart but misses the loaded gate

Eight waves used coherent graph reads, uncapped journal admission,
group Capture and eight-slot wake at 40 Capture/s, 100 Recall/s and
12 historical reads/s. Each offered one maintenance request at
18.250 s, in addition to 40 journal rotations. The control observed
the corpus version under the same store fence; the candidate wrote
a native checkpoint. Every arm reported runtime version 742 at
that boundary. The checkpoint cost is part of the preceding
serving wave, not moved inside the restart clock.

| Run | Startup trace | Native request | Request (ms from offer) | Recall p99 (ms) | Historical p99 (ms) | Misses C / R / H | Reap to fresh Capture (ms) | Jobs within 1 s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Off | Observe | 10.86 | 84.32 | 98.32 | 0 / 1 / 170 | 134.75 | 336 |
| 208593690 | Off | Checkpoint | 26.96 | 77.58 | 88.65 | 0 / 0 / 174 | 106.51 | 381 |
| 208593690 | On | Observe | 21.98 | 80.50 | 85.77 | 0 / 0 / 173 | 128.37 | 373 |
| 208593690 | On | Checkpoint | 36.71 | 78.46 | 87.77 | 0 / 2 / 174 | 112.33 | 388 |
| 1469792172 | Off | Observe | 22.15 | 79.71 | 94.71 | 0 / 0 / 169 | 138.79 | 383 |
| 1469792172 | Off | Checkpoint | 36.23 | 78.00 | 81.49 | 0 / 1 / 163 | 103.54 | 386 |
| 1469792172 | On | Observe | 24.79 | 80.78 | 114.95 | 3 / 11 / 175 | 125.55 | 381 |
| 1469792172 | On | Checkpoint | 29.24 | 80.61 | 87.37 | 0 / 1 / 171 | 113.90 | 381 |

Checkpointing cut untraced restart by 28.24 and 35.25 ms. All
four checkpoint arms improved relative restart, but all still
missed 100 ms. Only one passed the combined relative serving,
maintenance and worker-freshness screen (reverse-order, startup
trace on). The four maintenance calls themselves were below
100 ms; the relative deadline losses were in ordinary traffic.
Both startup-traced checkpoint arms missed the 5% perturbation
screen relative to their untraced counterparts. The traced
native-open improvement (about 64 ms down to 47-51 ms) therefore
localizes part of the work without measuring an exact untraced
effect. Bound journal reopen stayed around 12 ms; the candidate's
first Capture still took 34-41 ms inside the handler.

All 7,680 scheduled Captures replayed exactly, including three
late Captures in an observe arm. The 2,690 journals in each
wave reopened; historical packets excluded the future event.
Every arm had 2,689 nominations. Both completed and interrupted
checkpoint cuts passed under race instrumentation: after
SIGKILL and reap, the expected snapshot, Capture duplicates,
visible/future vector decision and bound journal survived.
This is scoped process-death recovery, not full ordered-rank
parity under pressure or proof against arbitrary power loss.
The first harness build stopped before measurement because an
inherited graph helper had not yet been staged; no data from
that attempt entered the comparison.

**Decision:** retain checkpointing as a recovery component.
Do not promote it as the serving or restart baseline. Focus
next on the first grouped write and require a fresh gate-passing
checkpoint policy before enabling maintenance by default.
See [next steps](NEXT.md). No production or provider changes.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
