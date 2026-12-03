# Source arrival wake and FIFO processing lease

Compare immutable 12, 30 and 60 ms leases on the head audit of
each eight-offer burst. Use four predeclared synthetic delay schedules
with early (3-11 ms), intermediate (16-29 ms), late (31-55 ms), and
never-returning heads. The younger seven have a signed envelope at
3 ms and a 5 s lease. Use the same scheduled 40 Captures/s and 100
Recalls/s, 96 audit offers, queue/worker caps, cutoff and session mix.
Compare matched schedule per build; these are not population estimates.

Source data is invisible to the executor until actual availability
in the fixture. An authenticated notification for the exact deferred
head may wake it before its lease ends, atomically saving the signed
bytes and clearing backoff. It cannot wake a later job, use a
future envelope, or revive expired work. Test wake persistence over
reopen as a separate check. The simulated source emits at the
fixture clock; it is not an external observation source or a
latency predictor. The worker may expire an arrived job whose
lease has already ended when processing resumes.

Preserve the shared state update order. Verify reopen and exact
posterior version and duplicate accounting. Report eventual and
20 ms recovery of head offers, and 20 ms completion of younger
offers, including refused or expired heads in their denominators.
Retain all fixed gates (96/96 audits by 20 ms, 40/40 Capture and
99/100 Recall by 100 ms). Compare foreground p95 against the
60 ms reference and do not promote on freshness alone. Report
source recovery versus freshness separately: neither measures
the value of a recovered label. No production or external calls.
