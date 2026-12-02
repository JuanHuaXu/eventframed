# Exact active-shard scoring from pinned published receipts

Replace only the active shard's native nomination call, using
the complete pinned ready inventory (at most eight rows) and
LibraVDB's unquantized cosine normalization, distance and public
score. Keep native fallback for an unproved inventory, storage
configuration or invalid vector. Archives and frozen shards,
global score/ID order, cutoff and final journal fence are unchanged.
No native mutation, no cached rejected result, no extra retry.

Match decoded payload, order and score bits across multiple queries,
cutoff equality, ties, bounded K and a parked pending write. Native
and receipt arms both use detached Capture, immediate pins,
four-worker verified startup and bounded/as-of audits. Replay the
104-receipt cut with 160 Capture offers at 40/s and 400 Recalls at
100/s, at 25% and 50% live in mirrored pairs in each build.

Apply the previous joint screen: ordinary no deadline loss, race
strict improvement in timely live Recall with history and Capture
preserved, first ACK and packet p99 within 10%, timely audits at
least 95%. Record both absolute targets separately.
