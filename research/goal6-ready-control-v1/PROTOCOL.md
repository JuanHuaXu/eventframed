# Ready-at-offer control for durable audit freshness

Pair two orders in four synthetic blocks per build. Within a pair keep
40 Capture/s, 100 Recall/s, 96 audit offers, identical sessions, follower
availability, dispatcher and 60 ms head lease. All ready sources are
signed and logically available at original offer. Change only the head
availability in the shifted arm. No artificial release sleep in either arm.
Envelopes remain invisible until their signed availability time.

Score all offers, not just accepted jobs. Keep the original gates:
96/96 audit completions by 20 ms, 40/40 Captures and at least 99/100
Recalls by 100 ms per wave. Require exact application/replay accounting,
persisted dispositions, valid source wake, and original FIFO order. Refusal
and expiry remain misses. Record offer-to-dispatch, booking, apply, sealing,
attachment and waiting separately, without treating phase p95s as additive.
Compare ordinary and race builds separately; race is a stress diagnostic.
This is attribution, not a serving baseline candidate.
