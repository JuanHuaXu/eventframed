# Live-only ready eight with matched startup

Use the same eight-slot and 20-image caps, one-slot pipeline and
required compaction as the ready-eight experiment. Compare four-row
control with live-only eight in control/eight/eight/control order,
ordinary and race builds. Use the same verified full eight-row
SIGKILL backlog, 96 then 160 Captures at 40/s, 400 Recalls per wave
at 100/s with mixed cutoffs, and background audits.

Both arms keep four through synchronous recovery and until a fresh
Capture has committed and its view publication has succeeded. The
first such success arms a process-local latch for the background
worker only. The latch is not a client delivery acknowledgment.
Existing duplicate and failed write paths must not arm it. Score
the exact startup reclaim batch and require no completed eight-row
retirement before the latch. Live selection still never waits for eight.

Preserve the prior crash matrix and gate guard. Score the same serving,
replay, image and audit targets plus exit-to-first-fresh-ACK. Record
whether the resumed race gain repeats. No baseline promotion on a
partial gate or an unverified restart regression.
