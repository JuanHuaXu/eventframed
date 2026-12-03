# The fixed cap does not transfer as a fast-recovery policy

Each run scored 2,048 unique trajectories across 96 cells;
each trajectory was reused across three receipt schedules.
This includes the exploratory weak-abrupt control. Appending it
left all original non-timing results identical. The final timing
repeat also matched all non-timing results exactly.

| Family | Fixed cap forward recovery passes | Late absolute gain passes | Worst non-forward excess |
| --- | ---: | ---: | ---: |
| Original abrupt | 0/6 | 6/6 | .00595 |
| Context-gated | 0/6 | 0/6 | .00235 |
| Gradual | 0/6 | 6/6 | .00214 |
| Weak abrupt (exploratory) | 2/6 | 6/6 | .00393 |

The cap missed every original abrupt early cell, even with
ordinary receipts. Original abrupt selected early gain was
.00112-.00136 with 14.66 timely post-change receipts on average.
Delaying the same selected receipts to 24-32 ticks reduced that
count to 11.93 and turned early gain negative (-.00125 to
-.00016). The corresponding harm rose from .00461 to .00595
against the .005 limit. This comparison changes availability,
not selected issue IDs, and applies to this delay distribution.

Weak abrupt recovered late benefit at the same signal amplitude
as gated and gradual. The gated failure therefore cannot be
attributed to weak outcomes alone, though the added control
uses fresh rather than paired seeds. The gradual score starts
at transition onset and does not measure post-transition
recovery in isolation. The cap's worst cell median time was
1.523x pair over the final runs with 8,705 nominal numeric bytes.

**Decision:** retain the cap as a bounded comparator for the
abrupt, ordinary/selected-delay setup, not as a baseline change
or general reversal guarantee. Retire cap-only recovery as a
cross-generator rescue. Earlier information availability and a
predictor that can condition effect magnitude on context are
separate leads; do not tune a cap to fit these past cells.

Run `node --test fixtures.test.mjs`, `node run.mjs`, and
`node score.mjs first.json second.json` here. Both completed
final runs and the machine-readable summary are archived.
