# Test the original deadlines across both arrival families

Keep the synchronized schedule as a regression, not a discarded
design case. Retain the shifted schedule as a separate family.
Changing several relative offsets together cannot isolate which
one explains the observed difference. For attribution, vary
historical phase alone and writer/rotation phase alone in crossed
arms, preserving the same operation counts and original deadlines.
Annotate overlapping capture transaction and receipt writer spans
with a common monotonic clock; retain a trace-off comparator.

Do not treat changing offered times as a runtime improvement.
If testing a server-side scheduling policy, count queue delay
from the original offer. A reserve promising only at selected
phases needs a bounded serving guard driven by live pressure
signals, not a rule that sees the future demand schedule.
Keep cohort harm and both original workload families in the
confirmation matrix. Measure active worker cost in addition
to starts; stale verdicts and complete evaluations may cost
different amounts.
