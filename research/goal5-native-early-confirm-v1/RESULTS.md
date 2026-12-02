# Confirmation separates small preload cost from a stable work reduction

All 18 waves passed receipt, cutoff, duplicate, journal and audit
accounting. Every Capture and historical Recall met its deadline.
Each ordinary arm also delivered all 400 live Recalls on time.
The two arms with preload read the same bounded table and the
preload-only arm issued no early rejection.

| Build | Seed | Preload-only / full span (ms) | First ACK ms, none / preload / full | Timely live, none / preload / full | Full joint pass |
| --- | ---: | --- | --- | --- | --- |
| Ordinary | 3109 | 0.148 / 0.147 | 36.039 / 30.903 / 32.109 | 400 / 400 / 400 | No |
| Ordinary | 3121 | 0.135 / 0.138 | 28.594 / 31.767 / 29.688 | 400 / 400 / 400 | No |
| Ordinary | 3137 | 0.152 / 0.146 | 28.465 / 34.665 / 28.489 | 400 / 400 / 400 | No |
| Race | 3109 | 2.080 / 2.143 | 98.460 / 95.805 / 98.234 | 400 / 400 / 400 | Yes |
| Race | 3121 | 2.248 / 2.183 | 100.570 / 95.883 / 99.107 | 400 / 400 / 400 | No |
| Race | 3137 | 2.287 / 2.250 | 96.027 / 99.307 / 102.305 | 400 / 398 / 400 | No |

Preload read 399-400 IDs in ordinary and 321-341 in race.
These are timed startup spans, not subtractions between runs.
First ACK moved in both directions and by different amounts
from the preload spans; the comparison does not attribute the
102.305 ms first ACK to preload alone.

In race, the full guard returned 370 stale verdicts before the
queue and 108 under lock, versus 479 locked verdicts without
the guard. About 77% of full-guard stale verdicts were early,
confirming the component work reduction. Both the full guard
and no-guard arm delivered 2,400/2,400 Recalls on time. Thus
the earlier matched Recall count advantage did not repeat.
The full guard passed 1/3 race and 0/3 ordinary joint gates.
In race it missed the relative Recall p99 guard in schedule
3121 (73.56 vs 64.44 ms), and first ACK in 3137.

**Decision:** keep the reject-only work reduction as feedstock,
not a baseline move. Do not optimize preload on the assumption
it causes all first-ACK misses, or tune the guard to recover a
Recall-count advantage not present on these controls. Further
qualification should require an independently sustained backlog
or evidence that the remaining misses originate inside the guard
or its preload. No deployment or downstream utility result.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`; rescore archived
logs with `node score.mjs .`. The isolated runner removes its cache.
