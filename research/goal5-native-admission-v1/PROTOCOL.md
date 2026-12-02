# Bound outstanding audits without changing nomination

On the isolated exact native Recall fixture, hold audit pace at
12 ms and expiry at 25 ms. Compare a nonbinding 16-slot counter
(the existing queue still holds at most four) against one and
two slots. A permit covers outstanding work, including execution.
Only already-nominated nonduplicates acquire permits. Release on
failed enqueue, expiry, completion, or teardown. Count calls at
the entry to Enqueue independently of their eventual disposition.
All arms use the same nomination policy and offered requests;
observed nomination counts can differ if Recall returns differently.
No future fields enter the admission decision.

Use fresh schedules 2521, 2543, and 2579 with rotated arm order,
ordinary and race builds, 160 resumed Capture offers at 40/s,
and 800 Recall offers at 200/s (half live). Only the resumed
wave receives the treatment. Require exact recovered receipts,
journals, cutoffs, and complete queue/permit accounting. Count
expired jobs, budget refusals, queue drops, and duplicates
separately. Require zero control permit refusals and zero
outstanding permits after drain.

For promotion require all Capture/Recall offers and first ACK
within 100 ms, no reduction in timely offers in either Recall
class, p99 and first ACK at most 10% above control, and retain at
least 95% of the control's timely audit count per identical
HTTP offer load. Timely here means completion within 25 ms of
Enqueue entry. Report counts, not just percentages of admitted
jobs. The fixed job limit is not a CPU or downstream utility
guarantee, and this fixture does not measure either.
