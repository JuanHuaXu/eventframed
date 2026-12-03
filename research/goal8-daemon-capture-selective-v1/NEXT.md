# Test orthogonal fixes before another dwell sweep

Retain ready-only, fixed dwell and selective dwell as distinct
controls. The selective detector cannot anticipate the first
Capture of a cluster. After that first commit it often sees a
batch that ready-only already could have taken. Thus fewer
windows do not imply more durable grouping or lower contention.
Do not tune the 8 ms gap or 7 ms window on this confirmation
matrix as if the resulting setting were independently qualified.

To advance jointly, treat the earlier-cutoff reserve, bounded
native checkpoint, and Capture grouping as separate factors.
Before composing them, measure whether the reserve retains
ordinary cohort completions when commit timing changes, and
whether the checkpoint's serving cost fits at the same offered
load. Keep aligned and shifted offers, exact replay, and all
original deadline clocks. Claim combinations only from a
matched experiment, not by adding improvements from old runs.

A different Capture design would decouple immutable search
from active writer locks, but only with an explicit version
bound before nomination and fail-closed receipt validation.
Directed backfill/deletion, commit uncertainty, and crash-cut
coverage are prerequisites. Never remove a lock on the strength
of an overlap trace alone.
