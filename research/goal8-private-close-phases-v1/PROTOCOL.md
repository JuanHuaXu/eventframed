# Measure the native storage close of private seal images

Run the same staged full-backlog restart with background audits, 96 then 160
Captures at 40/s and 400 Recalls at 100/s in each wave. Preserve the serving
controls, crash cuts, receipt replay and parity checks. In traced replacements
only, time successful synchronous private image closes; pass the callback
on that close call, not through a global path registry. Use the same
monotonic timestamps as the enclosing image-close and Capture traces.

Separate flush, engine lock, checkpoint, cleanup, fallback sync and file
close. Inside checkpoint, separate snapshot encoding/writing, index/community
work, metapage write/sync, header write/sync and optional file compaction.
Metapage/header spans include work besides sync; do not call them pure fsync
time. Collection shutdown and other database wrapper work are reported as
outer time not attributed to the engine. Time spent inside checkpoint is
nested, never added twice. Assert placement within each enclosing interval.

Report eight-row image closes independently and join those intervals to the
first full check through first physical release. Keep releases and censored
refusals separate, as well as ordinary and race-instrumented builds. There is
no change to durability, recovery, publication or scheduling in this test.
Normal closes must still call the original behavior without a callback.
