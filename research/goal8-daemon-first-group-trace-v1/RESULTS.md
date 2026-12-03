# Fallback index construction dominates the first grouped Capture

Eight loaded daemon waves retained coherent graph reads, ordinary
journal admission and eight-slot wake, at 40 Capture/s, 100 Recall/s,
12 historical reads/s and 40 journal rotations. Every one of the
7,680 scheduled Captures returned and replayed exactly, including
three that were late. All 2,690 historical journals per wave
reopened and historical packets excluded the future event.

## First grouped write after reap and reopen

Durations in milliseconds. The child measures nested intervals;
the reap-to-ACK deadline stays on the parent clock.

| Run | Native checkpoint | Reap to fresh ACK | Handler | Native transaction | Fallback index construction | WAL append | WAL sync |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | No | 129.86 | 38.22 | 38.05 | 33.57 | 0.022 | 3.78 |
| 208593690 | Yes | 123.52 | 50.33 | 50.17 | 41.34 | 0.040 | 8.20 |
| 1469792172 | No | 129.67 | 39.74 | 39.59 | 34.95 | 0.029 | 4.06 |
| 1469792172 | Yes | 106.36 | 32.21 | 32.06 | 27.64 | 0.021 | 3.80 |

Fallback construction accounted for 82-88% of handler time in
these four traces. Queue pickup and the grouped writer/event fence
each took roughly 2-3 microseconds. Transaction-state preparation
took 0.24-0.28 ms, and the conditional automatic checkpoint call
was around one microsecond or less. The fallback timer includes
pre-storage index construction, not WAL sync or index publication
after durability. We did not timestamp individual collections or
change the index, so the evidence points at a stage, not a
guaranteed gain from any particular data structure.

The untraced checkpoint arms reached a durable Capture in
111.27 and 112.71 ms versus 123.55 and 129.63 ms without
maintenance. Checkpoint publication itself took 55.29 and
28.68 ms from offer. Every loaded restart missed 100 ms, and
none of the four matched checkpoint comparisons passed the
combined relative serving guard. Both reverse-order trace pairs
passed the restart perturbation screen; neither first-order
pair did. Treat the phase breakdown as diagnostic, not an
undisturbed estimate of serving. Audit completions remained
within the 95% paired floor in all four comparisons.

Directed published/interrupted checkpoint, graph-pair and
worker race controls passed. The scorer rejects backwards or
missing Capture phases, lost replay and retimed maintenance.
A setup attempt stopped on a source anchor before timing and
did not contribute any measurement.

**Decision:** test an actual transactional delta-index candidate
on fresh matched stores. Keep grouping, synchronous WAL and
the existing lab baseline. Do not trade search quality or
receipt durability for a lower restart number. See [next steps](NEXT.md).
No production or provider changes.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
