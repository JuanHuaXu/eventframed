# Separate sealed-file opening from exact proof on the startup path

Trace each sealed archive's start, file open completion and proof
completion using one child monotonic clock. Store times in the
worker's own result and publish only after joining all workers.
No file opens, reads, or readiness checks are removed. The
one-pass proof checks the full set before readiness in all arms.

Use four workers as the fixed mechanism control against two and
six. Rotate order in three fresh matched schedules (2953, 2957,
2963). Run ordinary and race at 40 Captures/s plus 200 Recalls/s
(160 and 800 post-reopen offers, half live). Keep four Recall
dispatch workers, full two-slot audits, ready-only journal
batching, and restart proof constant. Only sealed startup width
changes in the resumed arm. Maintain absolute and relative gates
for serving, first ACK, audits, receipts, cutoffs and journals.

Report total open/proof work over the six files and the open and
proof spans of the last-finishing file. Overlapping worker spans
are not additive wall time. The last-finishing file does not by
itself identify the full wall-time critical path. Attribute only
the tested fixture; do not infer deployment boot or power-loss
behavior. A subphase gain alone does not move the baseline.
