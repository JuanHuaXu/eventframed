# Per-offer Capture timing across staged and resumed load

Keep post-lock exact view reuse and the same placement, two-wave
recovery, mixed-cutoff Recall and background audit policies in both
arms. Disable the rejected binding notification. Use ordinary and race
control/trace/trace/control order to check observer cost. Same 40/s
Capture and 100/s Recall, with all offers in the denominators.

Send a test-only offer ID with each fresh Capture attempt, not with
the later receipt replay. Join all 96 requests in each wave to a single
handler row. Buffer the 192 rows in the child and emit them after HTTP
shutdown. All interval measurements use elapsed monotonic time on
their own side of the socket. The scorer checks exact coverage,
durable receipt/ACK agreement, and nested timing accounting. Keep
learning-gate, capacity/policy outside attempts, append-owner wait,
append work, publication gate, and publication-owner wait separate.
The capacity/policy difference includes bookkeeping, not just sleep.

For late ACKs, bracket the writer's receipt-ready time relative to
the offer. Lower bound: client pre-send time plus handler-to-receipt.
Upper bound: full response time less the rest of the handler after
the receipt. Use a 30 microsecond ambiguity margin and leave
unresolved cases unknown. Removing one observed duration is arithmetic
sensitivity, not a counterfactual throughput estimate. No serving
change or baseline promotion in this diagnostic.
