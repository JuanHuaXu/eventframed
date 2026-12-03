# Partition active Capture ownership under mixed daemon load

Repeat the writer-ownership replay with aligned and fully
shifted arrivals crossed with trace off/on and two reverse
arm orders. Keep the original demand clocks, exact Flat
prefilter, FIFO, cutoff, replay and deadline gates. Use
the same per-transaction phase hooks as the startup study
inside the ordinary trace-arm Capture group, with bounded
retention and no logging of event content.

Map each phase record to its uniquely enclosing Capture
event-lock interval. Require ordered marks for the outer
partition, valid nesting for the optional WAL and automatic
checkpoint marks, and no missing or truncated records.
Partition the active event hold into lock setup, planning,
transaction staging, transaction state construction and
index preparation, native storage, native publication,
and Store publication and replies. Distinguish the portions
of historical event and receipt waits that overlap those
phases; report each lock separately to avoid counting one
Capture hold twice. Native WAL and checkpoint are nested
diagnostics, not additional elapsed time.

Use the same 5% p99 and no-new-miss trace screen. Treat
phase distributions from failed trace arms as diagnostic only.
No phase interval is a causal savings estimate. Keep serving
policy unchanged and use exact native/recovery controls.
