# Per-offer Recall tail attribution

Keep the live-eight and matched four-row policies, startup path,
40 Captures/s, 100 Recalls/s, audited two-wave workload and full
backlog crash witnesses. Use identical tracing in all four arms
per build (control/eight/eight/control). No production access.

Join all 800 scheduled Recalls per arm to a single server trace
using a test-only request ID. Use local monotonic durations on each
side. Buffer the server rows until graceful HTTP shutdown. Reuse
the existing nomination, retry and journal timers; add route
acquisition and release, search on immutable versus append images,
SQLite begin/insert/commit, and audit admission. Keep nested spans
separate so that stages are not counted twice.

Report the resumed p50, p95 and p99; valid or failed offers at and
above 100 ms; and full phase explanations for all offers at or above
80 ms. Score the separately labeled live and historical cutoffs.
Preserve unclassified time instead of attributing it to a guessed
cause. A dominant span includes waiting and host scheduling. This
is a traced comparison, not evidence of observer non-inferiority
or a deployment-grade latency distribution.
