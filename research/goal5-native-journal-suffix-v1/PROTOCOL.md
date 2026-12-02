# Journal snapshot validation over the changed receipt suffix

Hold four shared Recall workers, full two-slot audits, exact
retrieval, and the successful-reply durability and cutoff rules
fixed. Compare the existing in-lock all-receipt map against
building the exact map from slice offsets strictly after the
captured revision. The fixture validates dense revisions at
reopen and allocates the next dense revision under the lock.
Check suffix offset, current cardinality, and every visited
revision; otherwise reject. Keep SQL duplicate lookup, capacity
gate, insert and lock scope unchanged. No extra reads are introduced.

Before load, compare the two validation functions on dense prefixes
with past, present and future receipts, equal-cutoff receipts,
semantic graph changes, stale or future captured revisions and no
motion. Also check that a missing required revision fails closed.
Keep existing integrated reopen, forced-cutoff, exact packet,
and duplicate tests. Both builds must pass.

Use four new rotated matched schedules 2741/2753/2777/2791
with 160 Capture offers at 40/s and 800 Recall offers at 200/s
(half live) after restart. Only journal computation mode changes
between resumed arms. Report inspected receipts and motion timing
in addition to offered deadlines, class counts and p99. Reuse the
prior joint deadline, first ACK, Capture/Recall p99, and audit
count promotion gates. A reduction in scanned receipts is not
by itself a shipping win, and journal subphases are not additive
to handler or endpoint time. No production or utility claim.
