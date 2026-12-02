# Goal 8: Stop stranding bounded idle merges

Compare staged startup with existing compaction and staged startup
with the new idle-only fallback, mirrored A/B/B/A in ordinary and
race builds. Inherit the actual eight-row process-death scenario,
jittered 96 Captures at 40/sec, 400 Recalls at 100/sec, and background
audits. Preserve the existing Recall, Capture and eight-image gates.

Keep required compaction and the preferred idle equal-size policy
unchanged. Only if idle compaction has no canonical pair, consider
the two smallest frozen non-singleton images, excluding hot. Both
sources must be whole and their combined rows at most 16. The
same merge, verification, manifest commit, publish, and retire code
runs as for canonical pairs. The timed fixture checks original
payloads, cutoffs, receipts, first fresh ACK and audit ages.
Record terminal size by segment, including the hot image last. A
control stuck above eight with a bounded noncanonical pair establishes
selector exclusion for that run; a terminal state with no bounded
pair does not.

With unequal source sizes two and four and a distinct hot singleton,
kill before the durable manifest switch, after its first uncommitted
row update, and after commit. Verify raw manifest routing, quarantine
counts, recovered vectors and payloads, and exact receipt replays.
Verify that the legacy control and required path do not select the
fixture pair, and the fallback refuses pairs exceeding 16 rows.
These are process-death cuts, not a power-loss test.

Run `bash run.sh /existing/output` using pinned cached dependencies.
The baseline, current runtime and production are untouched.
