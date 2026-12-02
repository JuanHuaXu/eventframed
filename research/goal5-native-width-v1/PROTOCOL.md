# Shared Recall dispatch width under native loaded recovery

Earlier per-request traces showed about 88-97 ms median offer-to-
dispatch time among late race packets, versus about 18-22 ms
inside the handler. This is a symptom, not proof that width is the
cause: slow journal, Capture contention or scheduling can feed
back into the queue. Test three, four and six workers consuming
the same 16-entry shared queue. Do not change the server, reply
eligibility, scheduling of offers, or capacity. Hold two-slot
full audit execution, 12 ms pacing and expiry fixed. Change
worker count only in the resumed wave.

Use fresh schedules 2683, 2699, 2711 with rotated arm order,
ordinary and race builds, at 40 Capture/s and 200 Recall/s after
restart. Use 160 Capture and 800 Recall offers per resumed wave
(half live). Keep exact receipt, cutoff, journal, duplicate and
audit terminal checks. Compare dispatch and handler time, and
pin/nomination/journal subphases where available. A late packet
cohort varies by arm and is descriptive, not a matched latency
population. Busy offers count against deadlines, not as zero time.

For promotion require all Capture/Recall offers and first ACK
within 100 ms, no loss in either Recall class, no more than 10%
increase in returned-packet Recall p99, Capture p99 or first ACK,
and at least 95% of the control's timely audit count on every
matched pair. If wider dispatch helps queue delay but harms the
handler or joint gate, retain the attributed result only. This is
a harness concurrency change, not daemon tuning or utility proof.
