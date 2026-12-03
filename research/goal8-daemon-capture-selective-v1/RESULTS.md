# Selective Capture dwell does not rescue the joint serving gate

Eight untraced, counterbalanced daemon waves used the same
eligibility-first Flat store at 40 Capture/s, 100 live Recall/s
and 12 historical reads/s. With 960 prefilled rows, both of
the new seeds ran aligned and shifted clocks. Only the candidate
enabled the 7 ms enqueue-anchored wait after a known close
same-tenant arrival. FIFO, cutoff rules, WAL sync and durable
publication were unchanged, with no scheduled checkpoint.

| Seed | Clock | Grouping | Durable groups | Capture p99 ms | Recall p99 ms | History p99 ms | History misses / 288 | One-second audits / 2689 | Restart ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 110638907 | Aligned | Ready | 747 | 25.76 | 35.62 | 40.56 | 64 | 104 | 125.93 |
| 110638907 | Aligned | Selective | 679 | 23.95 | 36.89 | 39.92 | 68 | 68 | 125.83 |
| 110638907 | Shifted | Ready | 913 | 21.84 | 43.47 | 26.31 | 14 | 95 | 118.96 |
| 110638907 | Shifted | Selective | 835 | 25.06 | 42.49 | 23.74 | 6 | 75 | 120.95 |
| 37169114 | Shifted | Selective | 840 | 25.30 | 42.35 | 21.70 | 5 | 65 | 113.99 |
| 37169114 | Shifted | Ready | 912 | 19.12 | 41.36 | 23.84 | 4 | 87 | 115.93 |
| 37169114 | Aligned | Selective | 687 | 24.30 | 39.02 | 40.19 | 67 | 103 | 115.94 |
| 37169114 | Aligned | Ready | 742 | 25.58 | 37.68 | 37.87 | 69 | 89 | 115.50 |

The candidate used 120--229 collection windows per wave,
totaling 209--888 ms in the helper outside both locks. It
reduced durable groups from 3,314 to 3,041 overall (8.2%).
No pair met the 10% reduction gate. Historical misses totaled
146 versus 151 for ready-only, but rose in two pairs. Only
one pair passed the historical relative gate; shifted Capture
p99 regressed in both. Timely background completions fell
from 375 to 311; only one pair retained at least 95%. All
restarts exceeded 100 ms even though the relative restart
guard passed in all four comparisons.

All 7,680 Captures and 19,200 live Recalls met 100 ms.
Capture replay, returned journal reopen, fractional cutoff
and retirement controls, and all 384 native oracle checks
passed. Directed admission and before/after commit process-death
tests passed under race instrumentation. This does not test
recovery from power loss.

**Decision:** keep ready-only as the comparator. Set aside this
8 ms detector as a production candidate. Its lower wait use
relative to the earlier fixed-window study is descriptive
across runs, not a matched static-versus-selective comparison.
Retain the fixed-window group-count result as a component and
move to [orthogonal fixes](NEXT.md) instead of tuning these
thresholds on the same seeds. No release or production changes.

Re-score with `node score.mjs | diff -u summary.json -`,
test the schedule with `node --test schedule.test.mjs`, and
replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
