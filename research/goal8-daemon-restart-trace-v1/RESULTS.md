# Loaded recovery and the first write both consume the restart budget

Eight process-cold launches compared light and loaded cuts with
startup tracing off/on. Every launch ran the coherent graph pair,
ordinary journal admission and eight-slot idle wake. The loaded
cuts were prepared at 40 Capture/s, 100 Recall/s and 12 historical
reads/s for 24 seconds with 40 rotations. Do not interpret these
as cold host reboots, archive restores, or production measurements.

| Run | Cut | Trace | Reap to ready (ms) | Ready to fresh ACK (ms) | Reap to fresh ACK (ms) |
| --- | --- | --- | ---: | ---: | ---: |
| 208593690 | Light | Off | 24.37 | 5.78 | 30.15 |
| 208593690 | Light | On | 19.71 | 6.37 | 26.08 |
| 208593690 | Loaded | Off | 89.88 | 34.99 | 124.87 |
| 208593690 | Loaded | On | 87.71 | 37.81 | 125.52 |
| 1469792172 | Light | Off | 22.99 | 5.52 | 28.51 |
| 1469792172 | Light | On | 19.78 | 5.61 | 25.39 |
| 1469792172 | Loaded | Off | 89.38 | 41.53 | 130.90 |
| 1469792172 | Loaded | On | 89.55 | 45.95 | 135.50 |

Every light cut passed 100 ms through a first durable Capture;
every loaded cut missed it. All 3,840 scheduled loaded Captures
replayed as exact duplicates and offline verification found all
2,690 journals per loaded wave and both journals per light wave.
Historical packets excluded the deliberately future event. Light
seed and marker Captures were not included in the duplicate count.

| Run / cut | Native corpus open (ms) | Bound journal reopen (ms) | Rank-delta open (ms) | Service init (ms) | Graph prime (ms) | First Capture in handler (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 light | 3.75 | 0.78 | 0.91 | 0.30 | 0.01 | 6.21 |
| 208593690 loaded | 63.94 | 12.14 | 0.90 | 0.10 | 0.01 | 37.66 |
| 1469792172 light | 3.54 | 0.69 | 0.85 | 0.23 | 0.01 | 5.48 |
| 1469792172 loaded | 64.97 | 12.09 | 1.41 | 0.10 | 0.01 | 45.81 |

The child intervals use its own monotonic clock. The parent
deadline includes process launch, readiness handoff, and
response. It is not simply the sum of the listed child stages.
Loaded native open is the largest measured interval. The
additional 38-46 ms in the first handler rules out readiness
polling as the sole cause. This trace does not separate native
recovery work inside open or queue versus transaction cost inside
the first Capture. All four trace/control comparisons passed the
5% timing screen; two pairs per cut are diagnostic evidence only.

The initial runner stopped before measurement at a generated
source anchor. The corrected fixture passed inherited graph
and worker race controls and four negative scorer checks.

**Decision:** retain the current lab comparator and the 100 ms
loaded restart target. Focus on verified native recovery and
the first grouped write; changing graph prime or early-ready
reporting cannot address the measured gap. See [next steps](NEXT.md).
No baseline, production or provider changes.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
