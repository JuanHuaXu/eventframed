# Attribute the capped daemon tail without retuning

Use the measured two-slot regression as the diagnostic fixture:
coherent graph reads, historical cutoff, one 24-second schedule
per wave, 40 Capture/s, 100 Recall/s, 12 historical reads/s, 40
rotations and no backups. Cross tracing off/on with the audit
worker off/on, all with the same two-slot admission. Run two
counter-ordered repetitions. Untraced capped arms are the
perturbation controls; uncapped serving remains the comparator
from the previous experiment, not a new arm here.

Keep the original per-offer completion clocks (including
dispatch delay) and require durable Capture replay and matched
historical journal recovery. The trace screen compares Capture,
Recall and historical p99 (no more than 5% growth) and misses
(no extra), separately per mode and repeat. Retain diagnostic
rows when the screen fails; do not call them undisturbed.

Capture outer receipt timing and sequential per-attempt
markers for permit acquisition, ID stripe, store read fence,
receipt lookup and insert. Measure initial successor pauses
outside attempts. Inside insert retain the existing generation
queue, SQLite commit, witness update, and sync clocks. Report
sync as nested in commit, not in addition to it. Compute
conditional medians for the 24 slowest ordinary Recalls and
maximum per-attempt hold after acquiring a permit across all
traced Recall/audit attempts. Hold is measured through the
attempt's return and may include tiny cleanup after release.
Retain ordinary frames and historical read results separately.

A long recorded permit wait is where backlog was observed,
not proof of what stalled the holder or why backlog grew.
Look for shorter competing intervals, large hold outliers,
and repeatable alignment with rotation offer timestamps.
Trace findings do not qualify a cap or imply that delaying
rotation fixes the issue. No deadline changes, provider calls,
or production changes.
