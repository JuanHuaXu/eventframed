# Exact preparation reuse cuts cost, not the selector gap

Cached and rebuilt preparation produced identical attempts,
missing dispositions, refuted scopes and correction packets in
23,040 matched comparisons in each run. The cache built eight,
four or one times over eight rounds, depending on input lifetime.
The replay charged the first build and did not retain authority
values. Fixed-count outcomes also matched across timing repeats.
All timed and fixed outcomes had zero unsafe corrections and
zero null refutations.

| Rounds per immutable input | Ratio of cached / rebuilt lane time at 8 scopes per round |
| --- | --- |
| 1 | 0.995-1.010 |
| 2 | 0.649-0.659 |
| 8 | 0.393-0.407 |

These are ranges of cell medians across both timing runs, including
filtering, ranking, batched SQLite and adjudication. Every selector
met the 10% speed screen in all eight non-null streams per cell
at lifetime eight. At lifetime one, the no-harm screen passed
for every cell; random, uncertainty and lanes had 8/8 compliant
streams in each, and minimax had at least 7/8.

This shared compute gain did not make the reserved lane a better
allocation policy. At each mode's own uncertainty budget it won
on both distinct refuted and corrected scopes versus both
controls in zero of the non-null streams at every tested lifetime.
At lifetime eight, it also retained under 95% of pure minimax
corrected-scope coverage in every visible-dissent stream.
The two runs reuse the same synthetic seeds, and the measured
workload assumes repeated immutable inputs at those lifetimes.
It does not measure their prevalence, production retention memory,
external verification cost or agent outcomes.

**Decision:** keep shared prepared groups as a fixture efficiency
component, not a selection or deployment change. The frozen
consensus reservation remains retired. Any new allocation design
needs a separately predictive as-of signal and should use the same
preparation for both controls; further speed tuning here does not
address the quality failure.

Run `node --test prepare.test.mjs` and `node run.mjs` (Node
with `node:sqlite`). Both raw machine-readable summaries are kept.
