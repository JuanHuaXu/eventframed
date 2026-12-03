# Disabling background work does not clear the daemon serving tail

Eight counter-ordered 24-second synthetic waves crossed worker-off
and eight-slot idle wake with request tracing off/on. Each wave
offered 40 Captures/s, 100 Recalls/s, 12 historical reads/s and
40 rotations. All 7,680 Captures finished on time and replayed
exactly, and all 2,690 historical journals per wave reopened with
cutoff exclusion. The worker-off arms accounted for all 2,689
nominations per wave as refusals, with zero ticks, starts or
completions. They did still build nominations.

## Untraced serving

| Run | Worker | Capture p99 (ms) | Recall p99 (ms) | Historical read p99 (ms) | Misses C / R / H | Restart to fresh Capture (ms) | Jobs completed / within 1 s |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Off | 77.42 | 118.16 | 119.37 | 0 / 143 / 152 | 125.41 | 0 / 0 |
| 208593690 | Wake | 78.00 | 115.56 | 113.29 | 0 / 150 / 156 | 125.46 | 404 / 396 |
| 1469792172 | Off | 75.28 | 113.18 | 118.29 | 0 / 146 / 161 | 127.36 | 0 / 0 |
| 1469792172 | Wake | 74.69 | 116.06 | 116.77 | 0 / 151 / 163 | 137.82 | 399 / 390 |

Wake replicated the freshness component: 396 and 390 jobs met
one second out of 2,689 nominations (14.73% and 14.50%). Recall
p99 moved in opposite directions by 2.60 and 2.88 ms. Wake
had five to seven more Recall misses and two to four more
historical-read misses, so neither pair established serving
non-inferiority. Off also missed both absolute read deadlines
and the restart target. Removing execution/admission alone is
not a serving rescue; the result does not establish that wake
has zero incremental cost.

## Nested phase diagnostics

Medians among each traced wave's 24 slowest successful ordinary
Recalls, in milliseconds:

| Run | Worker | Candidate/state total | Graph lookup | Snapshot read | Search | Receipt total | Receipt writer fence |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Off | 61.38 | 29.10 | 29.80 | 23.76 | 32.06 | 28.63 |
| 208593690 | Wake | 56.84 | 27.95 | 28.25 | 20.44 | 34.82 | 32.68 |
| 1469792172 | Off | 58.81 | 29.74 | 29.01 | 11.49 | 30.59 | 28.92 |
| 1469792172 | Wake | 59.11 | 29.67 | 29.64 | 12.62 | 36.50 | 32.09 |

Candidate construction, certificate reads and residual loading
each had medians below 0.05 ms in the sampled tails. The graph
and snapshot accessors both acquire the store writer fence in
read mode. The measured accessor intervals include work other
than lock wait, so they are not direct lock-wait measurements.
The receipt's separately measured writer-fence wait was
28.63-32.68 ms, versus 0.28-0.36 ms for SQLite commit. Subphase
medians are nested and conditional; do not add them or treat
them as causal savings. All four traces failed at least one
perturbation guard, so these are diagnostic leads, not unaffected
estimates. The earlier standalone graph-pair research supplies
the candidate, not proof for this daemon configuration.

**Decision:** retain wake for lab freshness, with no serving or
release baseline change. Port the committed graph/snapshot pair
and test the packet and durability boundary under the same load
before changing journal admission or worker budgeting. See
[next steps](NEXT.md). No production or provider use.

The inherited 24 cutoff cases and the bounded wake control
passed under the race detector. Re-score with
`node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
