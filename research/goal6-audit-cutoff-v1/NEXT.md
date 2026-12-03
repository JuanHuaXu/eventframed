# Separate queue freshness from witness correctness

Keep both cutoff checks and the original fixed-frontier inputs. A
completion records that the audit ran, not that it is useful or that
the frontier is current. Never rerun an older job against a newer
frontier under its original identity.

At a 50 ms ticker and one dispatch per tick, the ideal capacity is at
most 20 starts/s against roughly 112 nominations/s in this workload.
Skipped busy ticks reduce it further. A FIFO job with 127 ahead needs
at least roughly 6.35 s just to reach its turn even before execution.
No validity proof can remove this queueing delay.

Transfer the short-backlog and bounded idle-wakeup feedstock to this
actual daemon worker. Compare strict versus cutoff-witness arms on the
same cadence and compare generic FIFO against a deadline-aware,
scope-fair admission policy under the same start budget. Count every
nomination, including intentional refusals, in the denominator.
Require that same-tenant cutoff-visible writes and deletions still
invalidate jobs both before and during execution. Add dense backfill
alongside disjoint future-only writes. Freeze a service-time envelope
before deciding whether a job can finish by its deadline; its timeout
must account for time already spent waiting.

Do not attribute the foreground tail to the worker without a matched
control. In parallel, split the daemon's aggregate candidate/state
span into graph read, committed snapshot acquisition, support/omission
certificate reads, residual loading, and pure scoring. Existing trials
already found writer-fence latency nested inside receipt persistence;
that does not identify which part of candidate/state time is blocked.
