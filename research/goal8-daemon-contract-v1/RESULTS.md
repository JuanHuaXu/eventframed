# The daemon preserves backup cuts but misses configured serving limits

Two repetitions of the same 24-second mixed schedule used the
real daemon HTTP contract over a private Unix socket. The lab
Store adapter used the same fixed-period journal compaction in
each arm. These waves included hash embedding, normal ranking
and packing, durable HTTP Recall journals, historical audit reads,
and the configured background fuzz queue. They did not use a
running OpenClaw instance or the remote provider path.

| Run | Policy | Capture p99 | Recall p99 | Historical audit p99 | Deadline misses C / R / A | Reaped exit to fresh Capture |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 208593690 | No backup | 75.88 ms | 115.06 ms | 121.63 ms | 0 / 124 / 152 | 122.77 ms |
| 208593690 | Interleaved | 79.37 ms | 125.68 ms | 133.32 ms | 0 / 194 / 168 | 130.32 ms |
| 208593690 | Staged serial | 80.76 ms | 115.12 ms | 111.19 ms | 0 / 121 / 160 | 124.16 ms |
| 1469792172 | No backup | 77.32 ms | 115.06 ms | 112.63 ms | 0 / 144 / 162 | 128.67 ms |
| 1469792172 | Interleaved | 80.05 ms | 116.88 ms | 131.46 ms | 0 / 147 / 169 | 122.36 ms |
| 1469792172 | Staged serial | 76.64 ms | 117.02 ms | 122.72 ms | 0 / 154 / 163 | 121.44 ms |

All 5,760 Captures met their deadlines and replayed as duplicates
after restart. All 96 in-wave backup offers were accepted on time
and restored exact paired archives. All four explicit one-slot
tests admitted one request and refused the other. Each wave
reopened 2,690 durable historical Recall journals, including
the two outside the timed wave. Restored archives matched the
live event and journal entries and honored acknowledged-before
and offered-after boundaries. Real historical packets excluded
the deliberately late event.

Staged serial improved backup offer-to-completion p95 from
188.50 to 171.70 ms and from 187.34 to 159.31 ms relative to
interleaving. It cleared both guarded foreground p99 metrics
against interleaving on both repetitions, but against no backup
only on the second. Neither candidate met every absolute serving
deadline. The no-backup waves also missed Recall and audit
deadlines. Real RPC readiness was 88.21-90.37 ms after reaping;
the first fresh durable Capture was later. Staged restart
met the relative comparisons but not the 100 ms absolute
daemon boundary in either repetition. This differs from the
earlier in-process Store restart interval.

At the fixture's 0.8 certainty threshold, each wave queued
128 background fuzz jobs, dropped 2,561
additional nominations, and completed none by the status
sample. The configured worker polls every 30 seconds, longer
than the 24-second timed wave; this is pre-first-tick queue
pressure, not evidence of starvation after the worker starts.
The historical audit read timing does not stand in for worker
freshness.

**Decision:** keep staged serial as a lab backup candidate,
not the configured serving baseline. Preserve exact contract
recovery as a component win. Neither changing backup order
alone nor relying on isolated Store startup will qualify this
daemon. [Next](NEXT.md), measure foreground RPC subphases and
an actual eligible background service window before selecting
a rescue. No production settings or defaults changed.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay on Darwin/arm64 and APFS
with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
