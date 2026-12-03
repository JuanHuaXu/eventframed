# Fixed seven-millisecond Capture grouping

Cross ready-only cap-four grouping with up to seven milliseconds
of deliberate wait before either Store lock, using the original
aligned and shifted offer clocks. Retain 960 prefill, Flat with
the eligibility prefilter, eight-slot FIFO, no native checkpoint
and no timing trace. Repeat in reverse arm order. The deadline
is anchored to the first enqueue, not the first worker pickup.
Respect earlier deadlines and first-request cancellation.
The selection policy sees only arrived work, never scheduled
future offers; the lab ID prefix scopes metrics only.

Compare the count and sizes of durable Capture groups containing
timed inserts, cumulative admission-window time, all-offer p99
and misses, restart, and one-second audit retention. Leave the
WAL durability and receipt publication path unchanged. Require
the before/after commit process-death controls, exact replay,
cutoff/retirement and top-20 oracle parity, and capacity and
deadline checks. Count all wait against the original offer.

Keep 100 ms Capture, live Recall and restart and 20 ms historical
gates. For a relative success, require at least 10% fewer durable
groups, at least 5% lower historical p99 with no more historical
misses, no extra misses or more than 5% p99 growth in the other
two foreground lanes, no more than 5% longer restart and at
least 95% of timely worker completions. Require replication on
both seeds in a clock family. This is a fixed-window screening
arm; do not assume an adaptive policy shares its tradeoffs.
