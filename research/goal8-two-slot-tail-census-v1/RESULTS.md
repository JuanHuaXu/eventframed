# Two-slot journal tail census

Six archived 21,600-offer runs use the same daemon and timing schema:
the one-file follow-up and rerun, the matched audit toggle, and the
two user replays. All use synthetic data. The toggle is one pair;
the repeats are not independent workloads or randomized audit arms.

Count misses outside primary checkpoint overlap, using the schedule
clock and the same inclusive interval check as the original verifier.
For each off-checkpoint late recall, subtract **one** recorded wait
from the observed schedule-to-response time and count remainders
at most 100 ms. This is fixed-trace arithmetic, not a causal
counterfactual. Waits are not added: counters can include multiple
sites and nest inside stage timings.

| Trace | All misses | Outside checkpoint (all routes) | Outside checkpoint (recall) | Subtract event-lock wait | Subtract writer-lock wait | Subtract journal-slot wait |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Toggle off | 8 | 0 | 0 | 0 | 0 | 0 |
| Toggle on | 9 | 1 | 1 | 1 | 1 | 1 |
| Rerun | 7 | 0 | 0 | 0 | 0 | 0 |
| Follow-up | 141 | 134 | 110 | 10 | 15 | 20 |
| User replay v1 | 8 | 0 | 0 | 0 | 0 | 0 |
| User replay v2 | 25 | 14 | 14 | 10 | 14 | 5 |

The latest off-checkpoint cohort ran at 101.60-148.22 ms. Its
writer-lock waits spanned 26.30-95.75 ms, vs. at most 32.62 ms
waiting for a journal slot. Ten of 14 handlers themselves exceeded
100 ms. The earlier severe burst reached 867.01 ms, and no single
wait explains most of its overruns even under this static subtraction.
It also affected capture and delete (12 misses each). Neither group
is evidence for turning the worker off.

The pinned store records event-lock wait for search; writer-lock
wait is shared by graph, snapshot and journal reads (among other
callers), so the field does not identify which reader waited or
which holder caused the wait. Do not interpret these fields as lock
ownership, SQLite sync time, or evidence that timing transfers to
the current routed Flat candidate.

**Decision:** Keep the diagnostic and no baseline move. The next
instrumented replay should distinguish pre-receipt writer holds and
name the reader site on the same clock. Use a directed hold as a
positive control, compare probe-on and probe-off overhead, then
require exact served and durable journal parity before promoting a
rescue. A journal-slot-only rescue is not the first choice for the
latest cohort; the severe burst stays a separate unsolved case.

```sh
d=research/goal8-two-slot-tail-census-v1
node --test "$d/analyze.test.mjs"
node "$d/analyze.mjs" \
  research/goal8-two-slot-audit-toggle-v1/{off,on}.json.gz \
  research/goal8-two-slot-audit-{rerun,followup}-v1/run.json.gz \
  research/goal8-two-slot-user-replay-{v1,v2}/run.json.gz
```
