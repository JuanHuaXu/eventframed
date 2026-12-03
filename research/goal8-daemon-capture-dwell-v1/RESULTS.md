# Bounded Capture dwell reduces durable commits but misses joint serving

Eight matched daemon waves compared ready-only groups of
up to four with an enqueue-anchored 7 ms aggregation window
outside both Store locks. Each offered 40 Capture/s,
100 live Recall/s and 12 historical reads/s, with 960 prefill.
Both used exact eligibility-first Flat search, eight-slot FIFO
and no scheduled checkpoint. The WAL commit path was unchanged.

| Seed | Clock | Grouping | Durable groups | Capture p99 ms | Recall p99 ms | History p99 ms | History misses / 288 | One-second audits / 2689 | Restart ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 672804213 | Aligned | Ready | 728 | 24.48 | 37.17 | 44.18 | 67 | 69 | 125.53 |
| 672804213 | Aligned | Dwell | 610 | 23.51 | 33.89 | 32.85 | 46 | 57 | 134.10 |
| 672804213 | Shifted | Ready | 919 | 17.28 | 39.31 | 21.97 | 4 | 96 | 126.08 |
| 672804213 | Shifted | Dwell | 728 | 20.43 | 27.59 | 15.73 | 0 | 84 | 131.65 |
| 91815542 | Shifted | Dwell | 728 | 20.64 | 33.78 | 19.86 | 2 | 49 | 123.65 |
| 91815542 | Shifted | Ready | 922 | 19.52 | 39.54 | 22.58 | 4 | 96 | 127.75 |
| 91815542 | Aligned | Dwell | 604 | 19.66 | 30.81 | 37.74 | 48 | 55 | 127.62 |
| 91815542 | Aligned | Ready | 733 | 21.32 | 35.20 | 40.17 | 69 | 107 | 114.06 |

Durable groups containing timed rows fell from 3,302 to
2,670 overall. All four comparisons exceeded the 10% group
reduction and 5% historical p99 improvement requirements.
Historical misses fell from 144 to 96; one shifted dwell
wave met every historical deadline. The other shifted dwell
wave had p99 below 20 ms but still missed two offers.
Observed time inside the optional grouping helper totaled
4.01--4.98 seconds per dwell wave across 604--728 windows,
outside the locks. Nothing was subtracted from offer latency.

All 7,680 Captures and 19,200 live Recalls met 100 ms.
Every Capture receipt replayed, returned journals reopened,
and all 384 native top-20 checks matched. Directed selection
tests and before/after commit process-death checks passed
under race instrumentation. The process cuts exercise the
unchanged group commit path; they are not power-loss tests.

No pair passed the joint relative screen. Timely background
completions fell in every pair (368 to 245 overall), shifted
Capture p99 exceeded the 5% guard in both pairs, and both
aligned pairs exceeded the 5% relative restart guard.
Every restart still exceeded 100 ms. This is a component
win for reducing sync-bound transaction frequency, not
a baseline or production qualification.

**Decision:** keep ready-only as the comparator and retain
the fixed window as evidence and a control for a selective
policy. See [next experiments](NEXT.md). No changes to release
defaults, provider or production access.

An initial setup failed before collection because the pinned
group fixture had removed its enqueue timestamp. Both arms of
the completed replay record it. Re-score with
`node score.mjs | diff -u summary.json -`, test the grader
with `node --test schedule.test.mjs`, and replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
