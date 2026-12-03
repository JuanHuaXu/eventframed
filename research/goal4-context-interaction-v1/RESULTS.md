# A bounded interaction bank recovers a small gated signal

Two runs over 2,048 unique streams and 96 cells matched
exactly apart from timing. Each trajectory used the three
matched receipt routes. All arms received the same labels within
each route. The test checks unchanged fixed-cap replay, bounded
output, and invariance to unavailable labels.

| Policy | Gated late Brier gain range over pair | Recovery passes, all forward cells | Worst non-forward excess | Worst median time over pair | Numeric bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed-cap triple | -.00050 to .00116 | 1/24 | .00476 | 1.566x | 8,705 |
| Two triples | .00033 to .00146 | 1/24 | .00424 | 1.627x | 8,705 |
| Triple plus four-way term | .00133 to .00179 | 0/24 | .00431 | 1.824x | 11,600 |

The four-way bank improved late gain over both controls in
all six gated cells. It remained far below the .005 late
absolute threshold in those cells and regressed late benefit
relative to the two-triple control in all 18 non-gated forward
cells. Both enlarged policies stayed within the inherited
harm and synthetic cost limits on these seeds. That does not
establish robust stationary protection or loaded service cost.

**Decision:** no baseline move. Retain the gated component as
representability evidence with measured cost, not a useful
general replacement. Do not default to a second family on every
prediction. A next design can make a conditional interaction
eligible only on independently available evidence of incremental
value; compare it with earlier evidence availability as a separate
intervention before multiplying the feature search space.

Run `node --test interact.test.mjs`, `node run.mjs`, and
`node score.mjs first.json second.json` here. Both full timing
runs and the summary are archived.
