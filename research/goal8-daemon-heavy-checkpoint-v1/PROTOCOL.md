# Checkpoint overhead on the write-heavy Flat tenant

Repeat the larger same-tenant Flat fixture (960 prefilled rows)
with and without native checkpoint publication at 18.250 s.
The control observes under the same store fence. Counterbalance
the two arms in the two pinned offer schedules. No runtime code
or defaults change; this is an isolated daemon overlay.

Each wave offers 960 Capture, 2,400 live Recall, 288 fixed-cutoff
reads and 40 rotations over 24 seconds, with eight-slot background
audits enabled. Require the published and observed cutoff versions
to agree within a pair; otherwise report the mismatch and do not
promote. The checkpoint itself must complete within 100 ms of its
offer. Time restarts from reap to the first new durable Capture,
without subtracting setup. Verify receipt replay, cutoff eligibility,
retirement and exact native top-20 scores before and after reboot.

Freeze the paired relative serving guard: no more misses per lane,
all-offer p99 at most 105% of control per lane, and at least 95% of
control's background completions within one second. A prompt
snapshot refusal counts as a miss. Report the same 100 ms Capture,
Recall and restart targets and 20 ms historical read target as
before. Report foreground misses near the checkpoint as a
descriptive diagnostic, not a new acceptance rule. Only qualify
the full fixture if every absolute and relative condition passes
on both schedules. Even a restart-only success does not qualify
release readiness or the background freshness requirement.
