# Retire stale carry using as-of trigger and receipt boundaries

Retain the prior 32 randomized paid labels per 512 issues, primary
proxy reads, base forecast, release times, and +0.015/-0.005 limits.
Freeze new seeds 482500-482755 across the same worlds, channels and
four receipt cells. Hold earlier data, costs and baseline fixed.

Compare original block-start latest, jitter latest, unguarded
carry and three frozen carry fences. None uses future state:

- Gap-start: after four quiet trigger ticks, discard observations
  issued before the first quiet tick. Receipts issued during the gap
  are eligible after release.
- Reactivation: after four or more quiet ticks, beginning on the
  first active tick, discard observations issued before reactivation.
- Two negatives: after two consecutive released negative labels,
  no more than 48 issue ticks apart, discard older positive support.
  A positive or missing receipt breaks the streak. Retain negative
  evidence and do not infer that the two labels are independent.

The first two fences operate on the old trigger only, not a hidden
regime label. Fence cutoffs apply to issue time, so an old label
cannot recover authority by arriving late. The two-negative fence
only invalidates positive contribution. All arms still request and
count the same observations. Gates remain 75% forward and alternate-up
recovery with 0.0001 upper harm endpoints for down and prior-adverse.
Report frozen paired fixed-look intervals and local computation;
no fit or post-hoc range choice from this test.
