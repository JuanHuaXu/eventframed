# Reject-only preflight removes most locked stale journal checks

The guard passed the focused equality, future-only, duplicate,
conflict, reopen and saturation tests. All 12 loaded waves passed
receipt recovery, cutoff, journal and audit accounting. Every
Capture and historical Recall met its deadline.

| Build | Schedule | Locked stale checks, control / guard | Additional early rejects | Timely live Recall (of 400), control / guard | First ACK ms, control / guard | Joint pass |
| --- | ---: | --- | ---: | --- | --- | --- |
| Ordinary | 3041 | 48 / 15 | 23 | 400 / 400 | 32.86 / 33.93 | Yes |
| Ordinary | 3061 | 24 / 14 | 20 | 400 / 400 | 33.68 / 30.28 | No |
| Ordinary | 3079 | 27 / 16 | 24 | 400 / 400 | 32.99 / 33.34 | No |
| Race | 3041 | 196 / 29 | 152 | 398 / 400 | 96.25 / 98.35 | Yes |
| Race | 3061 | 178 / 33 | 123 | 400 / 400 | 100.10 / 95.11 | Yes |
| Race | 3079 | 150 / 35 | 146 | 400 / 400 | 95.49 / 101.79 | No |

There were 421 early and 97 locked stale verdicts across the
race treatment waves: 81% of observed stale verdicts returned
before the journal queue. The race control recorded 524 locked
stale verdicts. These are attempted validations rather than
distinct requests; their totals need not match across arms.
All 378 race requests with at least one early rejection returned
timely packets. Neither arm changed the cutoff or let the early
hint authorize a journal write.

The race treatment met all Capture and Recall deadlines, but
schedule 3079 missed 100 ms first ACK and the Capture p99 ratio
(47.16 vs 41.38 ms). The two ordinary failed pairs exceeded
relative tail guards despite identical timely counts. The
study did not instrument how much startup time the persisted-ID
preload added, so the mixed first-ACK effect does not identify it
as a cause.

**Decision:** keep the early guard as a live Recall component,
not a baseline move. Confirm these scarce misses on fresh
schedules and isolate persisted-ID preload before replacing it.
Preserve duplicate-first handling and the cutoff proof. This is a
fixture result, not deployment, power-loss, or agent utility evidence.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` and rescore archived
logs with `node score.mjs .`. The runner removes its Go cache.
