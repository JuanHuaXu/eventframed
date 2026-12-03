# Native checkpoint during serving, with dirty restart measured

Keep coherent graph reads, ordinary journal admission, group
Capture, fixed journal rotation/compaction, eight-slot wake,
and the same Unix-socket workload. Every 24-second wave offers
40 Captures/s, 100 Recalls/s, 12 historical reads/s and 40
rotations. At 18.250 s offer one extra maintenance request.
The candidate asks the native engine to publish a checkpoint
using its existing snapshot/index/header protocol. The control
takes the same store fence and reads the current snapshot
without publishing a checkpoint. Ordinary admission, fixed
as-of checks and the generation journal are unchanged.

Cross checkpoint off/on with startup markers off/on, then
reverse arm order on the second repetition. Startup markers are
enabled only after the old process is killed and reaped.
The checkpoint cost belongs to the earlier serving wave, not
the restart clock; report it explicitly alongside the unchanged
end-to-end restart deadline. This is pre-crash maintenance,
not a rescue available after an unanticipated crash without a
recent checkpoint. Time from original offer, require the
maintenance request itself to finish within 100 ms, and report
its covered runtime version and replay boundary.

Before timing, test two process-death cuts with the actual
native engine and generation journal: complete checkpoint
publication and injected failure before publishing the new
metapage after a newer acknowledged delta. Kill and reap the
writer, verify duplicate Capture replay, matching durable
snapshot and journal, and visible/future vector reads. The
injection is local to the test engine; it is not a generic
power-loss proof.

Recheck exact replay of all scheduled Captures and historical
journals on every timed wave. Relative foreground non-harm
requires each operation's p99 to stay within 5% with no extra
misses. Preserve at least 95% of the paired one-second audit
completions with all nominations counted. Absolute gates remain
100 ms for Capture, Recall, maintenance and reap-to-first
durable Capture, plus 20 ms for historical reads. Faster restart
alone does not authorize shifting unacceptable work into serving.
No live providers or production use.
