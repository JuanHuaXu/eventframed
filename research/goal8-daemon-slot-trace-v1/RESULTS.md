# The second-scale capped tail is spent waiting for a permit

All eight matched 24-second waves used two permits, coherent graphs,
40 Capture/s, 100 Recall/s, 12 historical reads/s, 40 rotations and
no backups. Tracing was crossed with audit worker off/on. The
untraced capped waves had 306-396 Recall misses (p99 1.15-1.34 s);
traced waves had 352-391 misses (p99 1.12-1.32 s). All 7,680
Captures replayed exactly, including eight late Captures. All
2,690 historical journals per wave reopened with cutoff exclusion.

## Slowest 24 ordinary Recalls

Medians in milliseconds, conditional on the slowest successful
requests in each traced wave:

| Run | Worker | Receipt total | Permit wait | Corpus read fence | Receipt lookup | SQLite commit | Longest measured holder across the wave |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Off | 1342.58 | 1317.89 | 27.62 | 0.162 | 0.313 | 60.83 |
| 208593690 | Wake | 1175.25 | 1151.64 | 25.37 | 0.237 | 0.325 | 53.19 |
| 1469792172 | Off | 1342.23 | 1317.14 | 26.09 | 0.146 | 0.339 | 57.72 |
| 1469792172 | Wake | 1361.50 | 1340.52 | 28.02 | 0.232 | 0.341 | 57.03 |

Median stripe wait, generation queue wait and predecessor
pause were below 0.001 ms in those tail cohorts. The 0.112-0.128
ms sync medians are nested inside commit. Across all traced
Recall and historical attempts, permit hold p99 was 37.78-38.54
ms; the maximum was 60.83 ms. Within 14-18 s, the inner
client-contained intervals covered about 83-84% of the two
permits' elapsed capacity. This last diagnostic is an approximate
occupancy proxy: it excludes uncertain clock alignment at each
edge but includes tiny return cleanup after permit release.
It is not CPU utilization.

The waiters accumulated behind many comparatively short holds,
not a measured second-long SQLite transaction or single holder.
Waiting for the corpus read fence while already holding a
permit is a substantial part of the observed service time.
This localizes the queue and provides a mechanism to investigate;
it does not identify the writer causing each hold, show that
rotation caused the repeated onset, or prove that another lock
order would pass. The phase medians are not additive.

Two of the four trace/control comparisons passed the full
perturbation screen (first wake and reverse-order off).
The first off trace introduced more misses than its control;
the reverse-order wake trace exceeded the Recall p99 guard.
Both traced and untraced capped runs retained the slow tail.
The scorer initially expected mixed-case waiter fields; it
was corrected to read the actual lower-case keys without
changing measurements. Four negative scorer checks and the
inherited journal/graph/worker race controls passed.

**Decision:** keep ordinary admission with coherent graph
reads as the lab comparator. The fixed cap remains retired.
Move to the [restart target](NEXT.md) before another journal
tuning sweep. No production or provider use.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
