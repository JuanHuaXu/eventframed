# Two journal slots fail serving on the coherent daemon

All eight ordinary waves ran the same 24-second mixed schedule
at 40 Capture/s, 100 Recall/s, 12 historical reads/s and 40
rotations. The coherent graph/snapshot pair was enabled in
every wave and recorded 2,689 hits each. Capped arms reached
both permits and admitted 2,698-2,704 attempts; controls
admitted through the ordinary path with no configured cap.

| Run | Worker | Admission | Capture p99 (ms) | Recall p99 (ms) | Historical p99 (ms) | Misses C / R / H | Restart to fresh Capture (ms) | Jobs within 1 s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Off | Ordinary | 77.04 | 77.25 | 87.71 | 0 / 0 / 160 | 136.62 | 0 |
| 208593690 | Off | Two slots | 79.12 | 1174.04 | 1225.75 | 0 / 375 / 160 | 134.83 | 0 |
| 208593690 | Wake | Ordinary | 76.12 | 74.97 | 83.98 | 0 / 0 / 164 | 129.24 | 392 |
| 208593690 | Wake | Two slots | 80.12 | 1141.74 | 1185.07 | 1 / 356 / 175 | 133.64 | 388 |
| 1469792172 | Off | Ordinary | 80.20 | 78.82 | 89.06 | 0 / 0 / 152 | 130.06 | 0 |
| 1469792172 | Off | Two slots | 82.62 | 1406.45 | 1479.97 | 3 / 404 / 173 | 122.19 | 0 |
| 1469792172 | Wake | Ordinary | 77.51 | 77.80 | 81.49 | 0 / 0 / 166 | 129.54 | 392 |
| 1469792172 | Wake | Two slots | 78.87 | 1431.24 | 1446.77 | 0 / 404 / 161 | 120.44 | 383 |

The cap converted zero late Recalls in 9,600 ordinary offers
into 1,539 late Recalls in the matched 9,600 capped offers.
Every capped wave's first late Recall was offered between 14.011
and 14.151 s; 1,502 of the 1,539 were offered in the 12-18 s
block. The longest Recall took 1.94 s. This repeats with the
worker off and on in two arm orders. The narrow onset near a
scheduled rotation identifies a place to instrument, not the
cause: the run does not partition permit wait, queueing,
rotation, commit, or fence service times.

Every one of the 7,680 Captures returned and replayed exactly,
including four late Captures. All 2,690 journals per wave
reopened, and returned packets excluded future evidence.
Both wake pairs met the audit retention guard with 2,689 total
nominations per wave and no worker errors. This is not enough
to pass the foreground screen. Neither policy met the absolute
historical-read and restart targets, and every capped pair
failed relative serving.

Directed race cases on the real generation journal confirmed
that a waiting request owned neither stripe nor writer fence.
Cancellation left no row; a visible grouped Capture made the
waiting snapshot stale; a strictly future Capture allowed
the original journal to commit and reopen. The cap leaked no
permits and preserved exact and conflicting retry semantics.
Graph-pair and worker race controls also passed. The eight
serving waves used ordinary builds.

**Decision:** retire fixed two-slot admission as a serving
rescue for this daemon profile. Keep the admission/cancellation
invariant and the coherent-graph, ordinary-journal comparator.
Investigate the repeatable late onset with independent stage
timing, or tackle restart by splitting process startup from
the first durable Capture. See [next steps](NEXT.md). No
production settings changed.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
