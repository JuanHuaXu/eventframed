# Named writer probe: repeat on the two-slot audit fixture

Use the [named-writer checkpoint](../goal8-named-writer-v1/PROTOCOL.md),
including its pinned daemon, driver patch, receipt-hold positive control,
and wrong-mutex negative control. Run only probe-on, with a fresh process
and synthetic store on a Unix socket. The driver after applying the patch
has SHA-256
`cd99d1221bd2e96afbbade899c559026c2c66339b9ae7893d835db25f8124cd1`.
Keep audits enabled, two journal slots, 25 ms audit pacing, and the
original 21,600-offer schedule. No production or provider access.

Run the named-writer verifier with the archived probe-off trace solely
for correctness and coverage. The comparison is not an overhead estimate.
Run the existing attribution script and report off-checkpoint wait by
named site and named writing phase. A search event-lock wait is not
attributed to the separate writer mutex. Named read waits are not linked
to individual served requests, and the 10 ms probe does not exhaustively
capture all lock activity. Report non-reproduction explicitly if there
is no off-checkpoint serving burst.

As a separate analysis, run the unchanged
[tail census](../goal8-two-slot-tail-census-v1/RESULTS.md)
on the [unprobed v4 trace](../goal8-two-slot-user-replay-v4/RESULTS.md)
with the older severe follow-up, v2, and v3 traces in that order.
Interpret the subtraction of any single recorded wait as mechanical
arithmetic, not a prediction that removing that wait would recover
those requests. Waits may nest; never add them.
