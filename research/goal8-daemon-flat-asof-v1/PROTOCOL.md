# Eligibility-first Flat retrieval under sustained load

Adapt the prior warm ordinal availability lead to unsharded,
unquantized Flat. Both arms use the identical daemon, tenant,
capture grouping, graph pair, durable journal, and eight-slot
worker. Only the candidate enables the availability view.
Use the published 320/960 prefill mixed schedule at 40 Capture/s,
100 live Recall/s, 12 historical reads/s and 40 rotations.
Run without a scheduled native checkpoint. Reverse arm order
on the second seed; no timing traces during serving.

Build one bounded catalog under the event read lock, with a cold
build counted where it occurs. Update only committed new rows
under the event writer lock. Invalidate on other mutations,
missing ordinals or uncertainty. Time fields are authoritative
parsed values. Fall back to the existing exact expansion if the
catalog or result cannot be validated. An all-eligible cut uses
the existing search. No queries or corpus mechanisms are added
to prime the catalog before timing beyond the inherited pre-wave
fixture checks. Count build/update elapsed time cumulatively and
report it with observed service latency; it is not a deduction
from latency.

Require native top-20 oracle parity on both live and historical
cutoffs before and after process restart, durable receipt replay
and directed cutoff and retirement checks. Additionally exercise
the candidate search with a single eligible row, a one-nanosecond
cutoff, retirement and all-future sets. Require the candidate actually
to serve at least 288 pre-oracle filtered queries, incorporate
committed rows, and never fall back in this fixture.

Keep the matched non-harm and one-second worker retention guards
from the previous study. A viable historical improvement needs
no increased misses and at least 5% better historical p99 on both
repetitions at a size, without losing the other guards. Keep the
100 ms Capture, Recall and restart and 20 ms historical absolute
targets. Count snapshot refusals as misses. No default, lab
baseline or release changes based on a single passed component.
