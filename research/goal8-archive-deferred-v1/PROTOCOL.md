# Deferred retirement after ACK or idle grace

Use the staged archive harness and exactly the same two-wave mixed-load
replay. Add one scheduling rule. A durably retiring, unroutable slot
becomes eligible for cleanup after the first successful fresh ACK or
after 25 ms of staged readiness, whichever the maintenance loop observes
first. Once attempted, a cleanup error latches failure and fences new
read views and admission in that owner. It does not announce a spare.
New ownership and checked recovery are needed before serving again.
The grace is an eligibility time, not a bound on worker wakeup or I/O.

In separate roots, seed 24 exact receipts and kill the first owner
after the archive route commits but before either retirement.
Independently reopen the same root with one slot deferred. Kill
the second owner (a) after unlink, (b) after the empty spare is
verified but before its checked manifest update, or (c) after that
update. For (b), explicitly acknowledge revision 25 in the other
slot before starting cleanup. For (a) and (c), provide no Capture;
exercise the idle trigger. Reap both old owners before reopening.
Verify all original receipts, any fresh ACK, exact vector membership
and a subsequent successful Capture.

Also test no-traffic completion without a second kill, and inject a
failure after unlink. Require the failed slot to remain retiring,
all new serving to be fenced, and a subsequent independent reopen to
recover all 24 receipts. Report unlink lag relative to idle eligibility
and measured cleanup time, separately from load runs.

Repeat the 96/160 Capture, 400 Recall per wave ABBA comparison with
offline exact membership checks and audits in ordinary and race builds.
This is a native storage harness and process-death evidence only. It
does not qualify power loss, full daemon supervision, or an independent
latency bound. The tests use only isolated synthetic roots.
