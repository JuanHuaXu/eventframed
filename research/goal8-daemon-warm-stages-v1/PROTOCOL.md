# Attribute the warm tail after loaded prewarm

Compare the combined, hardened publishing and cut-receipt route with timing
off/on under the loaded-prewarm traffic shape, including the 950 ms Capture
and live Recall lead and the admitted plan at -45 ms. Use two new seeds,
aligned and shifted clocks, 40 Capture/s, 100 live Recall/s, 12 historical
reads/s, checkpoint, journal rotation and background audits. Keep the plan,
clock, cutoff, query mix, and durable and oracle checks fixed. The only
factor within a timing pair is the historical request probe.

Collect one fixed-size record per historical offer out of band after the
wave. Partition measured native scan, decode, binding, certificate,
posterior, residual-fetch, model, rank-delta and ranking work separately.
Within durable receipt time partition the internal initial-write admission
pauses, writer and stripe acquisition, journal lookup, journal queue,
commit and witness work. Pauses between attempts are not SQLite commit
time. Verify unique offer identity, positive parent-child clocks, and no
double-counting. Cold or unpublished attempts do not enter the warm tail.

Also report the unassigned remainder; named spans are wall time, not
exclusive CPU. A lead must be the largest measured component in at least
9 of the 12 slowest warm requests and have median at least 2 ms. Qualify
that lead only if the traced arm has no added deadline misses and all
serving p99 values are within the usual 5% non-harm bound, historical p99
is within 5% in either direction, both plans were ready, and timely audit
completions retain at least 95% without failures. Otherwise the spans are
descriptive. This is attribution, not a serving promotion experiment.
