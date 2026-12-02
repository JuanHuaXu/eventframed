# Attribute guarded parity recovery at unchanged receipt cost

Compare pair, hard scout, guarded balanced and one ablation:
allow a balanced expert into the mixture when both receipt bins
have weight at least two and the existing maturity floor is met,
without the expert's issued-gain threshold. Keep its estimated
coefficient, weight formula, base mass, recent-loss veto and
release schedule. This candidate still has to meet the existing
recovery, harm, late retention, time and state gates.

In a separate untimed trace, record the true synthetic triple's
bin support and activation at issue time, and score the guarded
proposal without its final veto. Also score an oracle mask
diagnostic using just the true triple's existing as-of estimate
at the maximum allowed mixture share .60, from the hidden change
onward. This diagnostic is evaluated offline and never enters a
forecast, issued receipt, update, or candidate. It is a probe of
estimation with perfect feature selection, not an attainable
upper bound or a promotion result.

Use 128 new matched streams in each inherited generator/world/
receipt cell. Early is the first 96 issues after the hidden
change. Track total later-release labels, reached support,
actual activation and final veto. Check unchanged-arm and
trace-on/off parity, and mutate labels unavailable before a
cutoff. Retain all results, including stationary and reversal
harm. Costs exclude telemetry, oracle calculation and labels.
