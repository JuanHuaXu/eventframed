# Historical read misses depend on the overlap of arrival phases

Eight daemon waves crossed staggered historical reads with
staggered Capture, live Recall and rotation. Each used 960
prefilled rows, 40 Capture/s, 100 live Recall/s, 12 historical
reads/s, the same Flat prefilter and eight-slot FIFO. Neither
sealing nor worker policy changed. No native checkpoint was
scheduled. Reversed arm order used the second frozen seed.

| Seed | Shifted lanes | Capture p99 ms | Recall p99 ms | History p99 ms | History misses / 288 | Audits within one second / 2689 | Restart ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 672804213 | None | 23.94 | 37.32 | 39.33 | 70 | 114 | 115.51 |
| 672804213 | Other | 22.47 | 40.73 | 36.10 | 25 | 74 | 116.74 |
| 672804213 | Historical | 21.77 | 35.21 | 22.54 | 7 | 86 | 120.32 |
| 672804213 | Both | 18.69 | 41.25 | 22.13 | 7 | 94 | 116.40 |
| 91815542 | Both | 21.26 | 43.01 | 22.83 | 6 | 84 | 114.43 |
| 91815542 | Historical | 22.82 | 36.70 | 29.89 | 13 | 82 | 112.25 |
| 91815542 | Other | 19.97 | 39.61 | 38.64 | 21 | 78 | 114.40 |
| 91815542 | None | 24.82 | 39.29 | 39.48 | 70 | 71 | 123.84 |

Shifting only historical offers reduced misses by 63 and 57
versus aligned offers. Shifting only the other lanes reduced
misses by 45 and 49. With other lanes already shifted, the
historical change saved 18 and 15 misses; with historical
reads already shifted, the other change saved zero and seven.
The interaction was -45 and -42 on the miss-reduction scale.
The benefits did not add. The strict predeclared dominance
screen did not pass, even though historical-only shifting
was the strongest single change from the aligned reference.
In the aligned arms, 136 of 140 historical misses were in
burst blocks, which had half the historical offers.

All 7,680 Captures and 19,200 live Recalls were on time.
Capture replay, returned journal reopen, the cutoff and
retirement checks, and all 384 native search oracle checks
passed. Every arm still missed at least one 20 ms historical
deadline and exceeded 100 ms to the first durable Capture
after restart. Worker completion counts varied with phase
without reaching a freshness pass. This is workload attribution,
not a server improvement or a production latency bound.

**Decision:** keep the serving comparator unchanged. Treat
historical and competing-lane offsets as interacting controls.
The competing-lane factor groups Capture, live Recall and
rotation, so the experiment does not identify the lock owner
or establish which of those lanes caused a given wait.
[Next](NEXT.md), attribute actual ownership under the
original synchronized offers before testing arbitration.

Re-score with `node score.mjs | diff -u summary.json -` and
verify the phase and contrast guards with
`node --test schedule.test.mjs`. Replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`. Both predecessor
artifacts still reproduce with the shared scorer.
