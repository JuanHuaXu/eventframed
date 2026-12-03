# Replay the residual audit deadline budget

Use both archived executions of the four source-delay schedules from
the published packing/audit checkpoint, with unchanged 20 ms deadlines.
Run the pinned harness once more on the same predeclared schedules.
The main comparison is ordinary builds, with race builds as stress
diagnostics. Same schedules do not give independent replication.

Compare actual completion to three fixed-work projections: remove
all post-readiness elapsed time (a policy-respecting structural
ceiling), remove application time only, or remove all other elapsed
time after readiness while holding application cost fixed. The last
two are attribution screens, not estimates of intervention effects.
Do not transfer application durations across leases or assume they
would stay fixed under a real scheduler or load change.

Keep the observed commit/expire decision for each burst and preserve
FIFO. For a recovered head, readiness is no earlier than its source
arrival or the common 3 ms availability of the younger seven. For an
expired head, siblings cannot be applied before its processing lease
ends. This does not assume that a scheduler knows which heads will
eventually return. Refusals stay in the original denominator and
receive no counterfactual gain. Only project bursts logged as one
common completion boundary; reject nonmatching or impossible traces.

Report the number of offers blocked before any application work,
the number rescued by each projection among structurally feasible
offers, and a median/p90 elapsed budget over structurally feasible
accepted bursts. A single numerical projection never promotes a
baseline. Reject a fixed-lease storage-only rescue if the structural
ceiling remains below the unchanged absolute gate. Use results to
select the next actual intervention, not to claim it has passed.

As a diagnostic only, also count actual completions within 20 ms of
the policy's readiness floor, with the full denominator. This includes
late-arriving evidence but still charges delayed dispatch and all
service after the floor. It never replaces the original offer clock.
