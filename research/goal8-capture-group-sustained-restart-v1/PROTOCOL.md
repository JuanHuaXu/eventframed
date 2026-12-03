# Sustained mixed cadence and timed Capture restart

Compare cap one and ready-only cap four, each with and without paired
backup, on two fresh synthetic seeds (599881 and 149927). Each ordinary
wave offers four consecutive six-second blocks at 40 Capture/s,
100 Recall/s and 12 historical audits/s (960/2400/288 offers). Alternate
steady and clustered blocks; reverse starting shape and arm order for
the second seed. Keep three generation rotations and six paired
backup offers per block, the exact same hardware, stores, worker
counts, queue caps, and receipt/prefix guards as the shorter replay.
Measure from original offer and report whole-wave and per-phase
results. Preserve absolute deadlines and 5% relative p99 gates against
both same-backup cap one and same-cap no backup. A single clustered
six-second race subset is a correctness test, not sustained timing.

Separately time three paired process-death restarts of deterministic
256-row stores with 16 acknowledged journal entries and three completed
rotations each. Only the pre-exit transaction cap differs. Use fixed
pair order 1/4, 4/1, 1/4. Kill the sole owner at a marker after all
fixtures are durable, reap it, then time Store.Open and first successful
fresh Capture including queue commit. Verify pre-exit corpus, journal
receipts, snapshot and exact duplicate replay after the fresh ack.
Measure from reaped exit, not fault inception or full service launch;
OS caches are not flushed. The restart screen requires first ack at
most 100 ms and cap four within 5% of matched cap one in every ordinary
pair. Report all times even if the gate fails. Race startup times are
not release evidence. No change to serving defaults without both
latency and correctness qualification.
