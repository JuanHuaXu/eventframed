# Stale-carry fences did not preserve eight-tick recovery

All jitter arms shared the same 32 paid label requests and releases.
The time fences operated on the existing trigger; the negative
fence saw only released labels. All ran on fresh synthetic seeds.

| Clean eight-tick arm | Forward recovery across channels | Down-harm upper endpoint | Joint passes / 4 |
| --- | ---: | ---: | ---: |
| Jitter latest | 38.8–39.7% | 0.0000465–0.0000652 | 0 |
| Unguarded carry | 73.5–75.7% | 0.0000802–0.0001094 | 1 |
| Four quiet ticks, cut at gap start | 61.1–68.6% | 0.0000589–0.0000945 | 0 |
| Four quiet ticks, cut at reactivation | 43.9–51.5% | 0.0000498–0.0000681 | 0 |
| Two released negatives | 73.3–75.5% | 0.0000793–0.0001075 | 1 |

The gap-start fence met the down-harm limit in all clean
eight-tick channels, but it failed forward recovery in all four.
The more aggressive reactivation fence lost still more recovery.
The negative fence stayed close to carry and did not increase the
number of passes. Clean fast carry and the gap rule each passed
two cells; no method passed any noisy or selected-nonreturn cell.
The isolated clean passes do not qualify a policy across channels
or supply a real-time signal for choosing between regimes.

## Why fixed blend retuning cannot fix the noisy cells

For fixed nonnegative weights summing to one, the Brier loss of
the blended forecast equals the weighted component loss minus
the weighted variance of its component predictions. Each component
lies in [0.395, 0.415], so that improvement relative to the
weighted loss is at most (0.020 squared)/4 = 0.0001. Thus even an
optimistic bound using the best component and this maximum variance
allows only 66.6–69.2% forward recovery in the noisy fast cells and
46.4–47.2% under selected delayed nonreturn. Neither can reach
75% on these finite samples with a fixed mixture of the tested
arms. This bound does not cover a context-dependent selector, a
new component, or a new evidence source.

All 32,768 traces met the request count. Race-enabled tests checked
late arrival across a fence, the issue-time cutoff, nonreturn
streak breaks and pre-release neutrality. Gap policy compute
averaged 3.2–4.3 microseconds per 512 forward issues, excluding
primary proxy scoring, acquisition and serving. Harm intervals
are descriptive fixed-look paired diagnostics.

**Decision:** keep the gap fence as a harm-control comparator,
not as a rescue or a default. Retire fixed blending of these
arms for the noisy cells, and do not retune the quiet threshold
on this holdout. Seek a separately observed receipt-validity
signal or a new selectively authorized expert. No baseline move.

Run `node --test bounds.test.mjs` and `node score.mjs` to verify
the checkpoint. `sh run.sh FRESH_OUTPUT_DIR EVENTFRAMED_REPO`
uses the pinned local parent harness and removes its Go cache.
