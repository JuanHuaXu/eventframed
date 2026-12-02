# Goal 8: Earlier credit versus plain admission headroom

One mirrored A/B/C/C/B/A comparison per build. All arms used
opportunistic four-row placement. Each offered 96 Captures at 40/sec
and 400 Recalls at 100/sec.

| Race policy | Timely Capture / 96 | Eventual ACK / 96 | Timely exact Recall / 400 | Both targets |
| --- | ---: | ---: | ---: | ---: |
| Four coupled slots | 81, 77 | 90, 88 | 397, 397 | 0/2 |
| Eight coupled slots | 96, 96 | 96, 96 | 396, 396 | 2/2 |
| Four logical, eight physical, early credit | 94, 96 | 96, 96 | 395, 396 | 1/2 |

All ordinary arms met both targets (96 Captures and 398-399 Recalls)
and did not form four-row batches. Neither ordinary early-credit arm
used a slot beyond the first four. In race builds the early-credit
arms inserted 37 and 11 intents while at least four physical slots
were already occupied. Thus the early release was exercised, but
it did not outperform plain eight-slot admission on the deadline gates.

Exit-to-ready in race runs was 51.8-54.3 ms (four), 52.8-55.5 ms (eight),
and 52.6-55.3 ms (early). Total unready time was 66.3-67.8 ms (four),
77.2-81.3 ms (eight), and 78.3-79.9 ms (early). This does not establish
restart non-inferiority. The old owner was not killed with eight
outstanding Captures; the common restart fixture starts from the prior
small pending state.

Warm handoff, every successful Recall's exactness, the eight-image
catch-up bound, and exact retirement and receipt replay of all ACKs
passed. The guard confirmed the two admission bounds, no release on
failed publication, and pinned-view correctness with all eight physical
slots occupied. Six inherited SIGKILL cut cases passed in each build,
with no race reports. These cut cases did not interrupt a new Capture
admitted using early credit, and do not establish recovery from the
full eight-slot backlog.

**Decision: keep the simpler eight-slot control as the next candidate,
without moving the baseline.** Repeat against four slots with an
additional seed/load schedule, and qualify restart at an actual
eight-slot backlog before considering promotion. Keep early credit as
bounded correctness and throughput evidence; do not prefer it while
the same physical cap without early credit is more reliable here.
