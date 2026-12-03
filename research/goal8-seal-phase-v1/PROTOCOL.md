# Backup sealing phase attribution without changing durability

On the same two synthetic arrival seeds, run four 24-second waves
per seed at 40 Captures/s, 100 Recalls/s, 12 audits/s, 40 rotations
and 24 backup offers. Pair trace on/off within each fixed-period
suffix arm and each smaller-window 27-part watermark arm. Keep
all serving and recovery checks from the prior study. No-backup
serving is not requalified here: this is a diagnostic, not a release
experiment.

The observational change records monotonic durations only after the
backup callback releases the seal timer. It separates peer/active
sync and digest, frozen source open/stat/clone/close, frozen-file
sync, frozen archive-directory sync, exact seal admission (layout
and receipt scans), manifest publish, and the root directory sync.
The total excludes lease release; the difference from the measured
call interval must be reported, not assigned to a phase. Work in
the open-loop driver or final offline restore is not measured by
these timers. Tracing is scoped to one backup via context. The
trace-off arm leaves the same hooks present without clock reads or
per-backup trace allocations from those hooks.

Require matching offered schedules, the same backup denominators,
exact durable contents, monotonic phase accounting, and traced
coverage of every successful seal. For interpretability mark a
trace pair as passing the perturbation screen only if every backup
verified within its original seal deadline, the trace adds no
deadline misses in Capture, Recall or audit, and all three p99s
are within 5% of trace-off. Failure means serving latency is not
trace-qualified. It does not establish instrumentation caused the
difference. Separate phase attribution, elapsed duration, and
foreground latency: serial wall times locate work in an archive
call, not causal effects on serving or physical I/O times.

Report the largest phases by total timed work and within the five
longest post-callback spans per traced wave. Compare fixed and
watermark arms by seed, and report number of frozen parts and
logical frozen bytes. Percentiles of different phases are not
additive. The race replay repeats only the fixed pair on six clustered
seconds. It checks trace isolation and recovery in both modes, not
the 27-part watermark race transition (already exercised separately).
