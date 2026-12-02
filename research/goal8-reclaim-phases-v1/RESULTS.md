# Goal 8: Reclaim commit dominates measured delete time

Two isolated runs at 40 Captures/sec and 100 Recalls/sec. The first
measured reclaim stages; the second repeated the comparison with nested
native transaction timing. Both use the exact warm and sealed-memo arms.

| Nested run | Completed pair deletes | Native delete (ms total) | Storage commit (ms total) | Storage commit p50/p95 (ms) | Digest checks, both (ms total) | SQLite marker (ms total) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary warm | 48 | 177.44 | 160.12 | 3.41/4.22 | 3.87 | 7.31 |
| Ordinary memo | 48 | 185.22 | 167.38 | 3.56/4.30 | 3.79 | 8.20 |
| Ordinary memo | 48 | 187.47 | 169.97 | 3.56/4.27 | 3.88 | 8.57 |
| Ordinary warm | 48 | 182.66 | 166.47 | 3.44/4.28 | 3.31 | 7.54 |
| Race warm | 30 | 116.21 | 103.58 | 3.54/4.24 | 29.12 | 28.63 |
| Race memo | 36 | 146.81 | 131.44 | 3.69/4.29 | 34.63 | 34.15 |

The commit represents 89-91% of the measured native-delete total across
arms, not of all placement work. It includes WAL append and sync, in-memory
application, and possible checkpointing; these were not isolated from
one another. Rebuild took 5.6-10.5 ms total per arm and agency preflight
less than 1 ms. Pinned attempts also add overhead: 44/88 race attempts in
the nested run spent 15.8/22.8 ms total on manifest preflight; they are
excluded from the completed-deletion table. Negligible owner-lock wait
on completed reclaim attempts does not mean Captures never wait for
reclaim; this is a measurement from the worker's side.

All ordinary arms in the first pass met both latency gates. In the
nested pass, one memo arm timed 95/96 Captures despite eventually
acknowledging all 96; the other three ordinary arms passed. Correct
on-time Recall was 396-397/400 in race builds. Memo improved race
Capture 47 to 71 and 55 to 68 out of 96, but neither pair met the
Capture gate. Both passes preserved the exact Recall and receipt
checks, the warm handoff, and the eight-image bound. Pair-reclaim resume
and placement drain/crash guards passed in both builds, with no race
reports. Runtime operation order was unchanged.

**Decision: no baseline change.** Moving digest reads off-lock is
unlikely to close the remaining gap by itself. Break down the commit
into WAL append, sync, apply, and checkpoint before choosing a rescue.
If fixed per-commit work dominates, test amortization with a strictly
bounded batch and a separate control for any change to capacity. Keep
durable destination publication before deletion and the native commit
before retirement, and repeat crash cuts and restart measurements.

Raw synthetic traces are compressed. Run `score.mjs` on decompressed
`ordinary.txt` and `race.txt`; set `EF_RECLAIM_OUTER_ONLY=1` only for
the first pass.
