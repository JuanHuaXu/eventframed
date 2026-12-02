# Wait once for a relevant pending Capture before pinning

Hold native write detachment, four-worker verified startup, exact
journaling, three fresh pins, shared queues and bounded/as-of audits
fixed. Both arms get the same pending publication signal. Only the
candidate may wait, without a mutex, once per Recall before a pin:
only for a pending row at or before the query cutoff, capped at
8 ms and leaving 20 ms before the original 100 ms offer deadline
or earlier caller deadline. A timeout falls through to the normal
pin; cancellation stops the candidate. Never hold a writer for
the reader, serve a pending row, or remove the final evidence fence.

Compare immediate/wait/wait/immediate at 25% and 50% live in both
builds, with 160 resumed Captures at 40/s and 400 Recalls at 100/s.
Use the same 104-receipt process cut. Directed guards cover equality,
historical bypass, caller budget, cancellation, timeout, notification,
the inherited parked native write, and before/after native crash cuts.
Report observed waits, their terminal outcomes, stale publication
windows, time-to-first-ACK, and original-offer serving and audits.

Screen as before: no loss of Capture or either Recall class in
ordinary builds, improved timely live Recall in both race pairs
at each mix, no Capture or historical loss there, p99/first ACK
within 10%, and at least 95% of paired timely audits. Report absolute
targets separately. No production or network testing.
