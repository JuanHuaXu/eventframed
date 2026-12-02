# Separate audit admission from snapshot invalidation

Use the same 104-receipt crash cut, staged reopen, 40 Capture/s and
100 Recall/s handler fixture. Keep seed waves on the control. Mirror
four resumed policies in both ordinary and race builds: idle/exact,
bounded/exact, idle/as-of, bounded/as-of, then reverse. Only the
existing single worker can start an audit. A start during active
Recall requires at least 20 ms since the most recent start; idle
starts retain their existing cadence. No foreground wait, new
worker, or extra queued work is authorized by this change.

The archive-only proof must hold before and after evaluation. It
requires unchanged delegate state from adapter open, compatible
semantic versions, a correctly bound evidence epoch, and at most 32
contiguous intervening append revisions, every one available strictly
after the original cutoff. Other stores retain exact equality.
Keep original event scope, snapshot label, timeout, queue cap and
summary-only output. Verify equal-cutoff, missing-motion, cap,
semantic, and evidence-epoch negative cases before the load.

Report timely audits (completion age <=25 ms), completion and stale
counts, accepted-job age, and all 400 offered Recall outcomes, not
just packet latency. Report Capture and first ACK separately. Advance
the combined policy only if both ordinary blocks improve timely audit
yield over their mirrored idle/exact control, lose no timely Capture
or Recall offers, and keep successful Recall p99 and first ACK within
10% of control. Report race timing and correctness separately; no
production SLO or baseline promotion follows from this fixture alone.
