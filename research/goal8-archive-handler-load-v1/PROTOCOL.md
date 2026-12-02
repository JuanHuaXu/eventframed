# Two-wave handler benchmark with exact journals and real audits

Compare eager versus one-slot staged recovery under the same archive
batch, prepared spare, cutoff rules, and three live slots. Run
eager/staged/staged/eager in ordinary and race builds. The storage cap
allows 20 native archive/append/prep paths plus one metadata Store;
neither arm gets an extra append slot. Only pinned local software and
synthetic content are used.

Seed eight turns through Capture. In a child offer 96 Captures at 40/s
and 400 Recalls at 100/s. Hold the sixth archive until all 104 receipts
are acknowledged so the named post-commit cut is identical. Reap the
SIGKILLed owner and exec a new child. It must independently verify the
104 durable receipts, then serve 160 Captures at 40/s and 400 Recalls
at 100/s. No warm-up before the resumed offers. Record readiness and
first ACK at receipt of stdout witnesses.

Use one Capture worker and three Recall workers with bounded queues,
recording original-offer latency. Capture may retry a capacity refusal
for up to 300 ms; the score still treats an ACK after 100 ms as late.
Recall checks 300 historical and 100 live-cutoff requests per wave.
Count snapshot conflicts and queue refusals separately; neither is a
timely Recall. Validate cutoff and expected nomination counts, and
reload the exact durable journal for every successful response after
the wave. Reconcile all ACKs and routes on final clean reopen.

Use the real background fuzz queue, not the storage harness audit.
Account for completion, staleness, failure, rejection and deduplication.
Compare p95 *per outcome* from the queue's enqueue-to-terminal clock.
Do not treat a stale terminal job as a completed audit. Requests reach
the actual Capture and Recall handlers through in-process dispatch in
test binaries, not a network listener or the shipping daemon command.
No production, external gateway, or power-loss claim follows.
