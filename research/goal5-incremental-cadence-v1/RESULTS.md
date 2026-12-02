# A bounded wait improves serving without reliably reducing rebuild work

The 12 ms quiet / 20 ms pending-age policy lowered terminal
p99 and raised timely sparse and broad delivery in all 16
pairs against immediate lean builds. It did not pass the
joint work, heap and serving gate.

| Run | Offers/s | Cadence/immediate median build wall | Serving/freshness/heap guards |
| --- | ---: | ---: | ---: |
| Initial | 9,000 | 0.971x | 4/4 |
| Initial | 12,000 | 0.947x | 3/4 |
| Repeat | 9,000 | 0.961x | 4/4 |
| Repeat | 12,000 | 0.989x | 4/4 |

The frozen work target was at least 5% savings at both
rates. Only the initial 12,000/s cell reached it. One
initial pair at 12,000/s used 12.4% more sampled object
heap, over the 10% guard. The repeat passed the absolute
freshness and paired guards but not either work target.

Cadence and the original builder always built two revisions.
Immediate lean built three in one repeat pair and two in
all others. The cadence arm's final-publication age was
58.33-72.81 ms, and every accepted mutation sequence was
covered by a publication within 83.29 ms. Median work
differences cannot be explained solely by build count;
matched schedules leave different scheduler interleavings.
The controlled delay changed when build work overlapped
queries, but this does not isolate the exact mechanism.

The directed race checks exercised quiet/age boundaries,
finish without bypass, capacity fencing, and atomic source
copying. Timed responses matched exact admitted revision
digests. Index and dense-table ownership stayed bounded.
These are in-memory rebuilds, not durable or live-service
evidence. Peak is sampled Go objects, not RSS.

**Decision:** retain build placement as a serving lead, but
retire this fixed wait as a work-reduction rescue on these
fixtures. No baseline move. A next study should price
rebuild work explicitly or address durable source replay,
not tune the same wait on these outcomes.

Replay offline with `node run.mjs NEW_OUTPUT` and
`node score.mjs NEW_OUTPUT/timings.jsonl`; set
`EF_REBUILD_REPEAT=1` for the second layout block.
