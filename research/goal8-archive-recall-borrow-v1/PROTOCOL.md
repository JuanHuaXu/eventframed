# Work-conserving Recall workers with reserved queue space

Keep three workers, 16 pending slots, late decode, bounded/as-of
audits, staged recovery, and the same 104-receipt crash frontier.
Seed waves use the shared queue and 75/25 historical/live mix.
Resumed waves still offer 160 Captures at 40/s and 400 Recalls at
100/s. Run shared/strict/borrow and its reverse at 75/25, then
borrow/strict/shared once at 50/50 as an alternate-mix stress check.
Repeat in ordinary and race-instrumented builds.

Strict and borrow use the same 12 historical and four live pending
slots. Workers prefer their own queue (two history, one live). Borrow
takes older work from the opposite queue only when its own queue is
empty at dispatch. No preemption, request expiry, extra execution
slots or new runtime classifier. Shared and strict retain their
original channel implementation. Verify dispatch preference,
two-way borrowing, bounded admission, FIFO and lossless close.

Count both classes over all original offers. Report queue refusals,
admitted wait, handler execution including conflicts, audit freshness,
Capture and restart. To retain borrow as a baseline candidate require
no fewer timely Capture, either Recall class or audits versus shared
in both ordinary pairs, packet p99 and first ACK within 10% of shared,
and in both race pairs strictly more timely live Recall than strict
while preserving strict's timely historical Recall and Capture.
The alternate mix may veto promotion if either class has fewer timely
Recalls than shared. One alternate-mix block is not confirmation.
No runtime or production settings change.
