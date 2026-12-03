# Attribute historical waits after pinning the native search generation

Cross request timing off/on with aligned and shifted clocks on the attested
pinned Flat view. Use two new schedules, 960 prefill rows, 40 Captures/s,
100 live Recalls/s, 12 historical reads/s, scheduled checkpointing,
rotations and background audits. Every arm uses the same view and receipt
authority; this is attribution, not a new serving path. Do not retime or
remove slow offers. Keep a separate receipt for each historical offer, keyed
to its frozen offer ID. Collect timing once after the wave with bounded
out-of-band storage rather than attaching JSON to the response.

Report cold lookup (including a build attempt), native pinned scan, payload
decode, decision writer-fence wait and bind work, and the receipt stripe,
writer fence, queue and durable commit. Treat the rest as unexplained by
these spans. On successful requests verify exactly one collected record,
parent-child clock reconciliation, separated cold and warm samples, and
unchanged native, epoch, cutoff and restart checks.
Journal spans count attempts internal to receipt insertion as well as
service attempts. Admission between journal spans remains in receipt-other.

Require every traced lane to have no added deadline miss and p99 within 5%
of its untimed control, and retain at least 95% of timely audits with no
failed work. If that screen fails, use the traced arm descriptively only.
The one-sided screen does not establish equivalent timing; also report
whether historical p99 differs by at most 5% in either direction, as an
additional descriptive check, not a revised screen.
A fence is a lead when it exceeds the other in at least 9 of the 12
slowest warm offers and its tail median is at least 2 ms. Report the lead
per pair; do not assume component attribution is removable wall time or
generalize from one clock to the other.

As an exploratory readout added after the first wave, subtract each measured wait separately and together
from the same warm receipts, counting remaining misses without rescheduling.
This checks whether one span could account for the miss count in a fixed
trace. It is not a causal counterfactual or a bound on a changed scheduler.
