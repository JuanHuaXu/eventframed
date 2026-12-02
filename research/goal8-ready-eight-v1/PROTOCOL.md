# Opportunistic eight-row durable batch

Keep both policies at eight coupled append slots, required noncanonical
compaction, one-slot lookahead, post-lock exact reuse and staged restart.
Use control/eight/eight/control order in ordinary and race builds. From
an eight-row acknowledged SIGKILL backlog, offer 96 then 160 Captures at
40/s, 400 Recalls at 100/s per wave with 25% live cutoffs, and audits.

Take eight only when eight contiguous committed append rows are now
available. Otherwise use the existing ready-four or pair path. Do not
wait for eight. Keep the lookahead width unchanged; if eight displaced
an earlier four-row preparation, the exact adoption guard must reject
the mismatched image. The dense eight-row seal keeps the existing
manifest compare-and-set, pin checks, single native delete transaction
and one durable marker transaction. Preserve one snapshot invalidation
per deleted row. Retain the unchanged 20-image and 16-row image limits.

Apply SIGKILL before/during/after the seal switch, after native delete,
and during/after retirement. Check all eight original receipts and
exact payloads after reopen, all markers, native presence/absence, and
the ninth offer refusal. Verify partial frontiers never select eight.
Report completed eight-row batches separately from measured serving
after restart. No promotion unless the repeated end-to-end gate passes
without a restart or integrity regression.
