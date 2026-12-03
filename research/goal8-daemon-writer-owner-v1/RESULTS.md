# Historical reads wait mainly behind active Capture holds

Eight daemon waves repeated the aligned and fully shifted
clock families at 40 Captures/s, 100 live Recalls/s and
12 historical reads/s, with 960 prefilled rows. The Flat
prefilter, FIFO, durable journals and checkpoint-off behavior
were fixed. All 7,680 Captures and 19,200 live Recalls met
100 ms. All Capture receipts replayed, returned journals
reopened, and all 384 native top-20 oracle checks matched.

| Seed | Clock | History p99 off / on (ms) | History misses off / on (of 288) | All-lane perturbation gate |
| --- | --- | ---: | ---: | --- |
| 672804213 | Aligned | 38.27 / 38.11 | 71 / 68 | Pass |
| 672804213 | Shifted | 19.18 / 20.49 | 2 / 3 | Fail |
| 91815542 | Aligned | 36.72 / 36.17 | 67 / 62 | Pass |
| 91815542 | Shifted | 20.85 / 22.62 | 3 / 3 | Fail |

The aligned traces passed the frozen 5% non-perturbation
screen on both seeds. The shifted traces did not, so their
ownership numbers are descriptive for the traced arms only.
No ownership log overflowed (5,536--6,603 windows per trace).

| Seed | Clock | Event wait | Event held by Capture | Event writer pending | Receipt fence wait | Receipt during Capture event hold | Receipt during Capture event acquisition |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 672804213 | Aligned | 120.81 | 52.62 | 68.07 | 98.45 | 62.39 | 5.52 |
| 672804213 | Shifted | 59.07 | 53.36 | 4.29 | 49.82 | 34.77 | 9.31 |
| 91815542 | Aligned | 86.80 | 70.10 | 14.79 | 102.60 | 63.47 | 8.53 |
| 91815542 | Shifted | 37.66 | 30.55 | 3.99 | 52.40 | 39.93 | 9.13 |

Values are summed milliseconds over the 12 slowest historical
offers per traced wave, not additive p99 components. In the two
aligned traces, Capture owned the corpus lock during about
140 of 201 ms of receipt fence wait. Roughly 126 ms overlapped
the Capture's active event hold, versus 14 ms while it was
waiting to acquire the event lock. Only two sampled event waits
crossed multiple measured exclusive owners; none of the receipt
waits did. Rotation call windows are not attributed as owners of
either Store lock. The event-pending overlap does not identify
which pre-existing reader held the event lock.

**Decision:** keep the baseline. The best next target is work
done inside an active Capture hold, rather than assuming a
fairer handoff or reordering nested acquisition will recover
the deadline. No wave met the combined historical/restart
gate. See [next steps](NEXT.md) for an isolated counterfactual.

An initial setup did not compile because the probe assumed a
standard corpus mutex. The completed run wraps the existing
lock interfaces without changing their policy; no waves from
the failed attempt were scored. Re-score with
`node score.mjs | diff -u summary.json -`, verify interval
accounting with `node --test schedule.test.mjs`, and replay
with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
