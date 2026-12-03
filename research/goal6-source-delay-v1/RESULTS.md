# Verified source wake and FIFO audit lease tradeoffs

Each row pools four synthetic waves with 48 head and 336 younger audit
offers. Timely means successfully applied within 20 ms from original offer.
Foreground deadlines are 100 ms from offer at 40 Capture/s and 100 Recall/s.

| Build | Head lease | Head applied / 48 | Head timely / 48 | Younger timely / 336 | Capture timely / 160 | Recall timely / 400 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary | 12 ms | 18 | 11 | 105 | 160 | 400 |
| Ordinary | 30 ms | 29 | 14 | 98 | 160 | 400 |
| Ordinary | 60 ms | 42 | 13 | 91 | 160 | 400 |
| Race | 12 ms | 6 | 0 | 0 | 12 | 2 |
| Race | 30 ms | 10 | 0 | 0 | 11 | 1 |
| Race | 60 ms | 28 | 0 | 0 | 10 | 0 |

All 336 younger audits per arm eventually applied without overtaking the
head. In ordinary runs, the 60 ms arm recovered every head whose signed
source returned; six never returned. The 12 ms arm kept 14 more younger
audits timely but lost 24 head observations relative to 60 ms. No lease
met the freshness gate. Race timings describe instrumented stress only.

Directed tests rejected a younger source, future signed bytes, and an expired
wake. A valid wake persisted across reopen, with exactly one application.
These results do not measure downstream evidence value or justify a serving
baseline change. Preserve FIFO; a dynamic lease needs prospective evaluation
using information available at offer time.

See [protocol](PROTOCOL.md), [summary](summary.json), and the sibling
[loaded handoff experiment](../goal6-handoff-load-v1/RESULTS.md).
Run `bash run.sh FRESH_OUTPUT_DIR` from the research checkout.
`node score.mjs .` reconstructs the archived summary from compressed logs.
