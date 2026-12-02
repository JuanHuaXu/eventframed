# Transfer exact service shortcuts to native durable serving

Use the pinned isolated LibraVDB archive-handler fixture, fixed
receipt-backed historical/live nomination and fixed 20 ms audit
pacing. Compare original evidence/grouping and rank preparation
against exact key-only grouping plus the concrete built-in ranker
shortcut. Do not alter vector search, receipts, persistence, restart,
audit scheduling, or event frames. The lexical workspace is absent.

Use two fresh matched schedules at post-restart 100 and 200 Recall/s,
50% live queries, 160 Capture offers at 40/s and a reproducible
104-receipt SIGKILL boundary. Reverse order at the second rate.
Run ordinary and race builds. Require exact reopened receipts,
checked journals, cutoff correctness, audit drain, and proof that
the enabled path actually executed. Compare Capture, Recall by
class, first ACK, and timely audits. Preserve the established
100 ms absolute deadline even where a relative comparison improves.
No promotion unless every pair keeps the absolute gate, loses no
timely Recall or Capture, and stays within +10% terminal packet p99
and first ACK, with no more than 5% timely audit loss. A single pair
per rate and build is qualification evidence, not generalization.
