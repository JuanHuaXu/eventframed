# One additional fresh pin with an original-offer budget

Compare fixed three fresh pins and a budgeted fourth after a stale
rejection. The fourth starts only with at least 20 ms remaining
before the 100 ms original-offer deadline, or an earlier caller
deadline. No deadline extension, timeout change, hold, or backoff.
A started attempt may finish late; the gate is not a hard timeout.
Do not retry unrelated errors or a canceled call. Preserve exact
journal, receipt, snapshot, and cutoff checks.

Hold shared admission, late decode, bounded/as-of audits, and
staged recovery from the 104-receipt crash fixed in both arms.
Keep seed waves unchanged. Keep 40 Capture/s and 100 Recall/s.
For each build run fixed/budget/budget/fixed at 25% live, then
use the same mirrored order at 50% live. Report every offer and
separate conflicts, queue refusals, and late successful packets.

Advance over the fixed baseline only if both ordinary pairs at
each mix preserve timely Capture, each timely Recall class, and
timely audit yield, with no more than 10% first-ACK or packet-p99
regression. Require more timely live Recall in both race pairs
at each mix without loss of timely Capture or historical Recall.
Check exact timing boundary, missing metadata and cancellation
in directed tests. Score a fourth-pin success separately from a
net improvement; resumed race startup is an independent gate.
