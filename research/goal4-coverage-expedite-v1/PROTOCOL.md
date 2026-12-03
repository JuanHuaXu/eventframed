# Spend a fixed number of early receipt attempts on feature coverage

Use the previous late selected receipt route and the same retained
issue IDs. One attempt per eight offered slots in each complete
32-tick block can release a retained receipt at four ticks instead
of 24-32. Never add a receipt. Charge every attempt even when the
source withholds the label. Compare late, the previous uniform
reservation, a random stopping-rule control, and feature coverage
with the same stopping rule.

For the latter two, look at the first three offers to set a score
threshold, then use one attempt on the first later offer exceeding
it or on the last slot. The coverage score sums inverse counts of
the current feature's 15 pair-value cells across prior *attempts*,
with 1 added to each denominator. Break score ties by a seeded coin.
The stopping control uses random scores alone. Features are read in
order; neither outcomes nor eventual receipt availability are
inputs. Feature balance is a design hypothesis, not an oracle for
the relevant triple. Compare slot timing against both controls.

Use four prior generator families, two dependence shapes and four
worlds with 64 new seeds per cell. Keep pair, hard scout, fixed-cap
triple and four-way bank unchanged on all routes. Apply the previous
early/late, harm and stationary gates: 0.003/0.005 improvement over
matched pair for forward recovery, at most 0.005 non-forward harm,
at least half of positive late scout gain, at most 4x pair replay
time and 16 KiB nominal numeric storage. Include measured planning
time and incremental numeric storage in candidate cost. Record
absolute route gains against late and within-route gains separately.
Repeat timings without retuning. Receipt costs are synthetic
attempt counts, not measured acquisition prices.
