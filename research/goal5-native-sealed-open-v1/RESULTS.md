# Sealed file timing and startup worker width

All 18 loaded waves passed recovery, cutoff, journal and audit
accounting. Each candidate verified all six sealed files and
96 native records before readiness. All 160 Captures and 400
historical Recalls met their deadlines in every resumed wave.

| Build | Schedule | Sealed phase ms, 2 / 4 / 6 | First ACK ms, 2 / 4 / 6 | Timely live Recall (of 400), 2 / 4 / 6 | Joint pass vs. 4 |
| --- | ---: | --- | --- | --- | --- |
| Ordinary | 2953 | 8.46 / 7.05 / 5.01 | 35.69 / 35.36 / 32.69 | 400 / 400 / 400 | Both |
| Ordinary | 2957 | 9.26 / 7.24 / 5.79 | 36.93 / 32.84 / 33.58 | 400 / 400 / 400 | 6 only |
| Ordinary | 2963 | 8.46 / 7.67 / 4.96 | 36.80 / 34.41 / 32.87 | 400 / 400 / 400 | Both |
| Race | 2953 | 34.34 / 24.46 / 20.01 | 108.96 / 101.25 / 95.56 | 394 / 391 / 398 | Neither |
| Race | 2957 | 33.85 / 25.91 / 19.61 | 110.52 / 100.84 / 93.47 | 397 / 397 / 400 | 6 only |
| Race | 2963 | 35.22 / 25.89 / 20.62 | 113.62 / 99.59 / 97.04 | 394 / 393 / 397 | Neither |

With four workers, summed per-file open spans were 19.0-20.1 ms
ordinary versus 2.8-2.9 ms for proof. Under race, summed open
spans were 30.9-35.8 ms versus 43.8-44.5 ms for proof. On each
four-worker race schedule, the last-finishing file spent 4.4-5.1
ms opening and 6.6-6.7 ms in proof, in addition to waiting to
start. Durations overlap across files and include scheduling;
the sums are not wall time or a CPU profile. Ordinary open
dominance does not generalize to the race build.

Six workers reduced sealed phase by 4.45-6.30 ms in each race
pair despite increasing summed open and proof spans. The first
ACK gate passed 3/3 race schedules versus 1/3 at four workers.
All six-worker relative gates passed. Its two failed absolute
race pairs lost exactly two and three live Recalls to terminal
snapshot conflicts, with zero queue refusals and no late
returned packets.

**Decision:** use six as the startup comparator in this fixed
six-file lab and qualify on new schedules before any baseline
move. The remaining race blocker is live Recall acceptance,
not the startup target in these traces. Examine its conflict
witnesses before altering retries; preserve the fixed cutoff,
journal durability, Capture and audit gates. No shipping timing
or power-loss conclusion.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`; rescore archived
logs with `node score.mjs .`. The runner removes its Go cache.
