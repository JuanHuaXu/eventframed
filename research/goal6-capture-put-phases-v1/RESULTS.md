# Capture's transaction tail is the dominant blocking phase

In four fresh ordinary pairs, trace-off and trace-on each finished
360/384 audits within 20 ms and eventually applied all 384. All
160 Captures and 400 Recalls per arm met 100 ms. One wave per arm
met the full gate. All four ordinary pairs passed probe neutrality;
no race pair did. No race audit finished by 20 ms.

| Ordinary trace | Time |
| --- | ---: |
| Wait summed across the three late audit batches | 25.161 ms |
| Overlap with Capture after its native transaction callback returned | 25.016 ms (99.42%) |
| Full Capture lock hold in traced waves, including non-overlapped time | 1,458.641 ms |
| Transaction-tail portion of those full holds | 1,381.693 ms |
| Encoding portion of those full holds | 2.136 ms |

The timed tail is from the end of staging to the return of the native
transaction. The pinned dependency routes this through transaction
validation and preparation, storage commit, and publication; the
measurement does not prove how much is WAL sync. It does rule out
moving the measured JSON encoding as the first rescue for these
misses. Capture event-lock wait is visible in total holds but did
not overlap these late audit waits.

**Decision:** no promotion. Follow the pinned native transaction
boundary and distinguish expensive preparation, WAL durability and
post-commit work. Prefer a rescue that amortizes or shortens the
dominant work while retaining durable acknowledgement, atomic
event/runtime-state visibility and replay. Do not disable sync, release
the shared state lock during a still-unfenced commit, or count background
success before durable publication. Baseline and production unchanged.

Run `bash run.sh FRESH_OUTPUT_DIR` and `node score.mjs FRESH_OUTPUT_DIR`
from the research checkout. Unit tests and both archived gzip logs
reproduce phase attribution and exact-replay evidence.
