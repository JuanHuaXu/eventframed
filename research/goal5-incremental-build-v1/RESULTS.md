# Packed build scratch cuts allocation, not reliably loaded heap

Reusing term-frequency storage and sizing known metadata
preserved the complete packed index structure. The cold
allocation and wall-time gains reproduced:

| Corpus | Lean/control cold allocation | Lean/control cold wall time |
| ---: | ---: | ---: |
| 2,048 documents | 0.440x in both runs | 0.660-0.661x |
| 8,192 documents | 0.454x in both runs | 0.731-0.738x |

Each cold cell summarizes 15 paired builds. In the incremental
handler comparison, both arms used identical budgeted scoring
and the digest recorder; only the builder differed:

| Run | Offers/s | Lean/control median total build wall | Lean/control median sampled peak |
| --- | ---: | ---: | ---: |
| Initial | 9,000 | 0.715x | 1.009x |
| Initial | 12,000 | 0.709x | 0.943x |
| Repeat | 9,000 | 0.718x | 1.026x |
| Repeat | 12,000 | 0.710x | 0.996x |

No cell met the required 10% median peak reduction. Two
initial pairs missed timely-count guards; five repeat pairs
missed a timely-count or latest-age guard. In one repeat
9,000/s pair, lean built three revisions versus two and
published the last after 82.61 versus 71.75 ms. Faster
individual builds can change which revisions get coalesced;
total build wall and final age are the measured end-to-end
quantities, not isolated per-index costs. No attribution of
the peak difference to one allocation site follows.

Directed race checks verified exact postings and ranking,
future exclusion, duplicate rejection and cancellation,
including reuse after a document with 1,500 unique terms.
All successful loaded responses matched their admitted
revision. Index and workspace ownership limits, and final
source sequence, remained intact. Sampled Go object heap is
not a process peak or a memory cap.

**Decision:** keep the allocation and build-time component;
do not move the loaded or runtime baseline. Test a separately
priced build cadence or durable source publication rather than
equating lower allocation churn with lower live heap.
No production, networking or held-out outcomes were used.

Replay offline with `node run.mjs NEW_OUTPUT`, then
`node score.mjs NEW_OUTPUT`. Set `EF_REBUILD_REPEAT=1` for
the fresh loaded layouts.
