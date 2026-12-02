# Goal 8: Four-row reclaim under mixed load

Two mirrored A/B/C serving experiments, both in ordinary and Go race
builds. Every arm offered 96 Captures at 40/sec and 400 Recalls at 100/sec
and used the prior sealed-image memo, warm handoff, and four-way
compaction. Rows below are ranges over four arms per policy and build.

| Build / policy | Capture <100 ms / 96 | Eventual ACK / 96 | Exact Recall <100 ms / 400 | Four-row placements during load |
| --- | ---: | ---: | ---: | ---: |
| Ordinary: cap two, pair | 96 | 96 | 398-399 | 0 |
| Ordinary: cap four, pair | 96 | 96 | 399-400 | 0 |
| Ordinary: cap four, opportunistic four | 96 | 96 | 398-400 | 0 |
| Race: cap two, pair | 67-73 | 74-77 | 395-397 | 0 |
| Race: cap four, pair | 72-74 | 78-81 | 396 | 0 |
| Race: cap four, opportunistic four | 73-79 | 88 | 395-397 | 6 |

The larger cap reduced ordinary logged Capture capacity waits from
29-46 to 0-5 per arm. The two four-slot policies isolate the additional
batching effect: under race stress, batching further reduced rejected
Captures (8 vs. 15-18), but 9-15 of its ACKs were already late. Each
batching arm had six four-row placements in the timed window and a
seventh outside it; ordinary arrivals did not produce a four-row batch
in this fixture. All ordinary runs met both targets. No race arm met the
Capture target; one batching arm missed the Recall target by one.

All serving ACKs were verified as retired and replayable with the
original receipt, all successful Recalls were exact, and catch-up
remained at eight images. Race-batching exit-to-ready was 52.7-53.7 ms
versus 53.3-56.3 ms for cap two; total unready intervals overlapped
(67.8-78.5 ms vs. 67.4-82.7 ms). No restart non-inferiority claim.

All six SIGKILL cuts passed in ordinary and race builds. The test
verified pre-resume manifest and native state across both uncommitted
transactions, quarantined the unpublished image, then recovered every
receipt and payload with no native append copies left. This was a
targeted process-death test, not a power-loss test or full gateway
restart benchmark. Standard pair-resume, memo, receipt, and drain/crash
regressions passed too. No race report.

**Decision: retain as feedstock; no baseline change.** Keep the capacity
control separate from batching in follow-ups. Investigate the serving
stages of the still-late ACKs and the missed Recall before extending
batch wait, changing durability, or increasing admission further.

The pilot serving logs were scored separately after both Go runs passed;
the repeat used the current runner with all six crash cuts. Restore
compressed traces to the names `ordinary.txt` and `race.txt` for
`score.mjs` to replay the reported serving counts.
