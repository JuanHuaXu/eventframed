# Goal 8: Actual Capture, Recall and audit handlers recover through the archive adapter

The isolated binary used EventFramed's real Capture and Recall service
and HTTP handlers, dispatched in independently executed test processes.
A seed owner acknowledged 24 turns, rejected the 25th with
`503 capture_busy`, returned a historical packet and completed real
background fuzz work. A second owner could not open the same live
root. The seed owner was killed after archive route publication,
before either source cleanup.

The replacement recovered 24 receipts and the original persisted
Bayesian journal, then acknowledged the same previously refused
turn. An original Capture replay was a duplicate; changing the
content at its key returned 409. Recall kept the same packed result
(one packed result from eight eligible rows), with no future rows.
The service's background audit worker completed again. A held-view
journal stayed compatible with a newer record after its cutoff,
but rejected a backdated record at the cutoff.

| Normal directed restart | Ordinary | Race-instrumented |
| --- | ---: | ---: |
| Reap to ready witness | 26.47 ms | 57.02 ms |
| Reap to first fresh handler ACK witness | 33.35 ms | 68.16 ms |

These are single observations for 24 rows and include exec and stdout
observation. Requests were in-process HTTP dispatch inside the child,
not socket or client round-trip timing. The test did not compare
steady-state handling, eager restart or the current shipping command.

In the injected deferred-cleanup failure case, health, Capture and
Recall all returned 503. The failed test process explicitly closed
and exited. Only after reaping it did the test supervisor start the
next owner, which replayed revision 25 and acknowledged revision 26.
The ordinary and race suites both passed. The failure fixture tests
fencing and the observed handoff, not automatic exit/supervision
wiring in the shipping daemon or arbitrary I/O faults.

**Decision: retain the handler adapter as a lab candidate.** The
isolation fence, journal snapshot predicate, cutoff and idempotency
checks hold for the directed fixture. Next run the matched two-wave
load through these handlers with real audit accounting, then qualify
the actual executable and supervisor path. No shipping baseline
change, multi-tenant equivalence, deployment or power-loss claim.
