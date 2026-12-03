# Reserve one of eight slots for earlier-cutoff audits

Repeat the eligibility-first Flat fixture at both 320 and 960
prefill, with ordinary eight-slot FIFO versus a seven-plus-one
reserve. Counterbalance the two schedules. Keep foreground
ranking, journal, checkpoint-off, burst clocks and retrieval
identical. No changes to the 50 ms credit, single worker, idle
guard or cutoff authority. Both arms count nominations by the
same online classifier.

Classify an enrolled-tenant nomination as earlier only when
its requested cutoff is strictly before the maximum cutoff
of earlier nominations in that tenant. A different tenant
cannot alter that maximum. This is a scheduling heuristic,
not an estimate of future usefulness or a valid cutoff
certificate. Earlier jobs cannot spill into ordinary slots.
Serve the reserve after three ordinary starts when both lanes
are nonempty, or use it when the ordinary queue is empty.
Nominations rejected by either cap still count in the denominator.

Accept no result unless the count of replayed Captures is
unchanged, all historical and live retrieval controls pass,
no offered lane gains deadline misses or more than 5% p99,
and the candidate improves total one-second completions by at
least 25% and earlier-cutoff completions by at least 25 jobs.
Additionally require at least 95% of the matched FIFO's timely
ordinary-cohort completions; do not trade an entire cohort for
a better total. Both repeats at a size must pass. Report all
8-slot conservation, dispatch, cutoff failures, cohort
coverage and one-second completion denominators separately.
The absolute 100/20 ms serving and 100 ms restart limits
remain unchanged. This does not test outcome usefulness.
