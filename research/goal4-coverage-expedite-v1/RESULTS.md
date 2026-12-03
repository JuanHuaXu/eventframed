# Coverage-weighted early receipt attempts do not rescue the challenger

The coverage policy used the same 15 attempts per stream as both
random controls and preserved every retained issue ID. Across two
same-seed timing runs, 2,048 unique synthetic streams reproduced
all non-timing outcomes. An unavailable outcome could not steer
the reservation, and the matched stopping control had nearly the
same mean issuance slot as the coverage rule.

| Route | Pair-value bins visited / 60 | Mean slot / 0-7 | Accelerated receipts | Early receipts |
| --- | ---: | ---: | ---: | ---: |
| Late | n/a | n/a | 0 | 12.14 |
| Uniform | 59.13 | 3.54 | 10.80 | 12.65 |
| Random stopping | 59.08 | 5.29 | 10.93 | 12.70 |
| Coverage stopping | 59.96 | 5.26 | 10.88 | 12.67 |

Means cover the forward streams. Occupancy describes selected
attempts, not the label coverage actually obtained. No route met
both recovery thresholds in any of the eight forward cells for
either model. The coverage route's best fixed-cap early Brier
gain over its matched pair model was 0.00221 against a 0.003
target. In gated cells, the four-way bank's early gain remained
negative and its late gain was below 0.005.

The coverage route did improve the fixed-cap model's absolute
early Brier versus its own late route by 0.00114 on average.
That is not a within-route recovery win. It stayed within the
non-forward harm, retention, and replay-cost limits with worst
0.00452 excess Brier and 1.68x pair median time for the cap model,
and 0.00383 and 1.93x for the four-way bank. Nominal numeric
storage was 9,337 and 12,232 bytes, respectively. Median
coverage planning cost was 12.04 microseconds per stream;
the matched stopping planner took 3.17. These are local replay
costs and hypothetical expedite attempts, not external acquisition.

A directed negative control partitions all 64 six-bit vectors by
three-bit parity. The partitions have identical counts in every
two-bit cell but opposite support for the target parity. This does
not explain every failed stream, but shows why balancing pair
counts cannot by itself identify which interaction needs evidence.

**Decision:** retire pair-coverage scheduling as a recovery rescue.
Keep the matched stopping control and the rule that attempts are
charged even when no label returns. Future prioritization should
be tied to an independently assessed incremental forecast or
actual acquisition economics, not blind pair coverage. No
baseline change.

Run `node --test design.test.mjs` and `node run.mjs`; rescore
the two archived results with `node score.mjs`.
