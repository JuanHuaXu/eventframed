# Selective Capture grouping on fresh arrival seeds

Freeze the 7 ms enqueue-anchored wait and cap four from the
fixed-window experiment. Enable the wait only with a same-tenant
ready neighbor within 8 ms or an observed same-tenant previous
arrival no more than 8 ms earlier. Ignore cancelled neighbors,
unknown timestamps and stale history. Do not inspect the
workload generator, fixture IDs, future time or cutoff labels.
Keep all waiting outside the Store locks and preserve the
existing deadlines and cancellation behavior.

Compare against ready-only in both clock families with two new
seeds and reverse arm order. Blocks deliberately alternate
clustered and isolated arrivals. The fixed-window study remains
a separate prior experiment, not another arm of this run.
No checkpoint, writer traces, foreground pacing changes or
worker policy changes. Report actual windows and timed durable
group counts, open-loop p99 and deadlines, exact replay and
native parity, and timely background completions.

The gates are unchanged: at least 10% fewer durable groups, at
least 5% lower historical p99 without extra misses, Capture and
live Recall p99 growth at most 5% without extra misses, restart
no more than 5% longer and at least 95% of timely audit volume.
Keep the 100 ms Capture, Recall and restart and 20 ms historical
absolute thresholds. Require both seeds to pass for a clock
family. No promotion based on component improvement alone.
