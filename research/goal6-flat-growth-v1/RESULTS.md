# Flat preserves serving headroom, but the larger audit gate stays open

**Retain Flat as the small-corpus lab comparator. Do not extend the
validated ready-source range.** The fresh larger fixture also changes
query diversity, so it does not locate a size-only crossover.

| Ordinary profile | HNSW audits by 20 ms / 96 | Flat audits by 20 ms / 96 | HNSW packed targets / 100 | Flat packed targets / 100 |
| --- | ---: | ---: | ---: | ---: |
| 640 ready | 0 | 80 | 59 | 88 |
| 640 delayed | 8 | 8 | 67 | 88 |
| 960 ready | 0 | 88 | 51 | 88 |
| 960 delayed | 0 | 8 | 55 | 88 |

Flat met all 160 Capture and 400 Recall deadlines; HNSW did not.
Flat pre-engine Capture work was 0.452-0.480 ms per operation
against 19.801-29.109 ms for HNSW, sized by actual completed writes.
Flat passed 96/96 post-reopen exact cosine probes and HNSW passed
91/96 in the ordinary build. Ordered packed IDs agreed on only 4 of 263 paired
successful responses. No paired HNSW target hit was lost under Flat,
but Flat missed the eighth query's target on all 48 of its offers.
It packed the intended targets on all 352 offers of the other seven
queries. These are synthetic target labels, not agent answer quality.
The eighth query has an independently reproduced representation
collision: the 32-dimensional FNV hash maps the target token and
the word calibration to the same bucket with opposite signs,
leaving the embedding exactly equal to the word review. Keep the
miss in the score. This is evidence of a fixture representation
failure, not proof of the particular downstream stage that lost
the target. Qualify on non-colliding held-out queries separately.

Flat recovered every returning head (11 of 12) on each delayed tape.
With FIFO and all returned heads retained, ideal 20 ms ceilings were
55/96 and 47/96 respectively, above the eight realized in each wave.
A tighter lease is not a substitute for the unmodified recovery gate.

In the two ready Flat waves, Recall journal holds overlapped 16.258
of 16.315 ms of combined audit writer wait in late batches. All 100
loaded Recall results per Flat wave held distinct durable journal IDs.
That is different from the earlier single-query workload. Start the
next rescue with the existing exact-scope split-journal comparator,
not additional Capture encoding changes or assumed key reuse. In
historical experiments that comparator still held the snapshot read
lock through receipt commit; remeasure lock hold and never infer
authority independence simply from a separate persistence engine.
Local reference checkpoints: split-journal batch coexistence
`c1cd27a8`; bound sidecar process cuts `6b3d28c2`.

In the race build neither index produced a timely audit. Flat
eventually applied 382/384 and HNSW 144/384. Flat met 160/160 Capture
and 197/400 Recall deadlines; HNSW met none. Flat scored 96/96
exact probes versus 92/96 for HNSW. Directed recovery, authentication,
reopen and exact replay checks passed; race timings are diagnostic.

No baseline or production upgrade. Run `bash run.sh FRESH_OUTPUT_DIR`
from this research checkout and `node score.mjs FRESH_OUTPUT_DIR`;
archived gzip logs reproduce the score. See the protocol for the pair
order and gates.
