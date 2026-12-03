# Availability and FIFO impose separate freshness ceilings

**Decision:** no promotion, and do not spend another run tuning a lease
against the same all-offer gate. The fixed 20 ms / 96-of-96 gate remains
failed. A ready-at-offer cohort can isolate storage and scheduling cost,
but its results cannot replace the end-to-end result.

## Bound

Each fixture burst has eight offers at time zero. Seven younger sources
become available at 3 ms; the head returns at delay d or never returns.
For deadline F >= 3 ms, at most 8 - I(d > F or never) can finish in
time, even with free storage, unlimited execution capacity, and an
oracle permitting immediate head expiry. If d > F and the policy
eventually applies that head, FIFO forces all seven younger writes to
follow it, reducing that burst's ceiling from seven to zero. Never-returning
heads are allowed instant expiry in both ceilings. This is a necessary,
optimistic bound, not an achievable schedule.

## Archived and replayed measurements

Across four waves (384 offers per arm), 18 heads returned after 20 ms
and six never returned. Ignoring ordering gives at most **360/384**.
Recovering every returning head under FIFO gives at most **234/384**.
These ceilings reproduced on a second execution of the same fixture
schedules, which is not independent confirmation.

| Ordinary head lease | Archived timely / 384 | Archived ceiling given actually recovered late heads | Replay timely / 384 |
| --- | ---: | ---: | ---: |
| 12 ms | 116 | 360 | 155 |
| 30 ms | 112 | 325 | 104 |
| 60 ms | 104 | 234 | 104 |

The 60 ms policy recovered all returning heads in both ordinary runs.
It still finished 130 fewer audits within the deadline than even its
order-conditioned ceiling. That 130 is not an estimated software speedup:
it includes actual source waits that are still below 20 ms, delayed
expiry decisions, dispatch, signing verification, contention and durability.
All race-instrumented arms had zero timely audits in both executions;
do not use those times as release-build forecasts.

No runtime receives source timing from this scorer. It reads the already
completed audit logs through the original validating scorer. The next
experiment should pair an all-ready control against new shifted source
tapes at the same offer rate. Keep end-to-end freshness, evidence recovered,
and foreground latency as separate gates. A reordering policy would require
an explicit, independently measured state-ordering contract; this result
does not justify one.

Run `node --test score.test.mjs` and `node score.mjs` from this directory.
`node score.mjs LOG_DIRECTORY` scores a fresh execution of the original runner.
