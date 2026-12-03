# The freshness gain survives shifted arrivals; the joint gate does not

Eight counterbalanced waves kept the earlier reserve and FIFO
policies fixed and changed only the offered clock and seeds.
All 7,680 Captures and 19,200 live Recalls met 100 ms. Captures
replayed, returned journals reopened, and all 384 native
top-20 parity checks passed. Neither policy missed a cutoff
or retirement control.

| Seed | Prefill | Arm | One-second completions (ordinary / earlier) | Starts | Capture p99 ms | Recall p99 ms | History p99 ms | History misses / 288 | Restart ms |
| --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 672804213 | 320 | FIFO | 3 / 90 | 481 | 18.82 | 41.00 | 22.91 | 5 | 94.07 |
| 672804213 | 320 | Reserve | 3 / 113 | 481 | 18.97 | 42.24 | 23.62 | 9 | 93.02 |
| 672804213 | 960 | FIFO | 3 / 91 | 481 | 19.05 | 39.79 | 24.32 | 8 | 117.34 |
| 672804213 | 960 | Reserve | 3 / 114 | 481 | 18.08 | 40.48 | 22.93 | 3 | 112.73 |
| 91815542 | 960 | Reserve | 2 / 115 | 480 | 18.66 | 39.59 | 23.59 | 5 | 117.05 |
| 91815542 | 960 | FIFO | 2 / 88 | 480 | 19.58 | 40.46 | 24.19 | 8 | 113.92 |
| 91815542 | 320 | Reserve | 3 / 114 | 481 | 18.36 | 41.03 | 20.69 | 3 | 89.97 |
| 91815542 | 320 | FIFO | 1 / 80 | 480 | 17.18 | 39.07 | 21.66 | 6 | 88.63 |

The reserve delivered 467/10,756 nominations within a second
versus 358/10,756 under FIFO (+30.4%), with 1,923 versus 1,922
starts. Earlier-cohort completions improved in every pair, by
23--34; two gains fell below the frozen 25-job minimum and
their total completion gains also fell below 25%. The ordinary
cohort never lost timely completions, but neither policy
completed more than 11 ordinary jobs on time across all four
of its waves. The comparison is near-equal in starts, not a
measurement of equal execution effort or useful learning.

Only one of four pairs passed the joint relative screen;
neither size passed both repeats. Every wave missed at least
one 20 ms historical deadline, and larger restarts took
112.73--117.34 ms. Shifted arrivals yielded 27 FIFO and 20
reserve historical misses; the respective earlier synchronized
counts were 289 and 280. This is a descriptive cross-study
comparison: Capture, ordinary Recall, historical and rotation
offsets all changed. Within the shifted study, 43 of 47 misses
occurred in burst blocks, with equal offered historical
volume in burst and steady blocks.

**Decision:** retain the reserve for controlled freshness
research, without changing the serving comparator. Keep both
arrival families. [Next](NEXT.md), change one phase family
at a time before attributing the serving gain to a specific
source of overlap. No production or provider access.

Re-score with `node score.mjs | diff -u summary.json -`, test
the schedule with `node --test schedule.test.mjs`, and replay
with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`. The prior
synchronized artifact still reproduces with the shared scorer.
