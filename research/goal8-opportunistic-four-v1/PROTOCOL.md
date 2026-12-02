# Goal 8: Separate append capacity from four-row batch formation

Reconstruct the published placement fixture with the sealed-image memo
enabled equally in all arms. Compare cap-two/pair, cap-four/pair, and
cap-four/opportunistic-four in mirrored order (A B C C B A), in ordinary
and race-instrumented builds. Offer 96 Captures at 40/sec and 400 Recalls
at 100/sec. Keep existing pair waiting, sync, compaction cap, restart and
serving targets. Count timed and eventual ACKs separately, exact timely
Recalls, batch sizes, catch-up images, and restart timing. The candidate
checks at most four committed contiguous append rows, performs no new
batch-formation wait, and falls back to the existing pair policy.

The first serving pass was followed by a repeat with opt-in process-death
cut hooks for the four-row case. In a small deterministic fixture, require
a real SIGKILL before seal, after its first uncommitted manifest update,
after seal commit, after the native delete, after the first uncommitted
retirement update, and after retirement commit. Inspect all four
manifest locations and native rows before recovery, reconcile images,
then verify the same placement resume primitive, original receipts,
all four row payloads, and absence of leftover append copies. Test the
three-row fallback and fifth-row capacity refusal. These cuts qualify
the fixture, not power-loss behavior or end-to-end latency after each cut.

Run `bash run.sh /existing/output all` from this directory with cached
dependencies. Nothing is applied to the active daemon or production.
