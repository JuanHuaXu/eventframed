# Charge historical prewarm to an admitted task plan

Compare lazy pinning to one explicitly scheduled prewarm on the same
hardened published-decision and cut-receipt configuration. Use 960 prefilled
rows, 24 seconds at 40 Capture/s, 100 live Recall/s and 12 historical
reads/s, scheduled checkpoint, rotation and background audits. Cross
aligned/shifted clocks and two new schedule seeds; vary whether competing
traffic opens on a burst or steady block. Leave offer and timeout clocks
unchanged. This does not use a shipping baseline or general tau forecast.

The controller offers an admitted plan for one known tenant and cutoff
45 ms before the traffic origin in both arms. The arm flag controls only
whether the server builds the view. Require the full plan response by 5 ms
before origin (40 ms readiness budget). Record the offer, start, response,
failure, native and encoded-payload bytes, build and wall time, and the
process-wide CPU delta. The latter includes other process work in the same
interval; it is not exclusive CPU accounting or an RSS measurement.

Plan scope and deadline, not next queries, determine the prepared view.
Do not postpone offers when readiness is late or silently retry rejected
plans. The directed race check must refuse wrong scope, expired and
cancelled plans, avoid duplicate construction, reuse after a strictly
future Capture, and invalidate on backfill and retirement. Verify durable
receipts and the existing native and decision-state oracle in every wave.
Plan expiry governs admission; a valid finished view is subsequently
governed by the original cutoff and mutation rules.

Keep the existing per-pair relative and absolute serving/restart guards.
Report readiness separately, and the first three offers without excluding
them from p99. Failure of readiness is not a reason to suppress telemetry
or declare unmeasured work free. Only a full pass can change the comparator.
