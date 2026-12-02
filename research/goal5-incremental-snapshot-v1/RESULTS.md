# Coalescing rebuilds can preserve all ordered mutations

Both runs accepted all six mutation batches per block. Each
block built two generations and coalesced four notifications;
the final source still contained every accepted edit, deletion
and insertion. An independent slice replay built the expected
views after timing. Every successful HTTP response matched its
pinned revision exactly. Latest revision age stayed under 90 ms.

| Run | Offers/s | Timely broad block / hybrid (2,132 offered) | Timely broad after final publication (852 offered) |
| --- | ---: | ---: | ---: |
| Initial | 9,000 | 1,727 / 1,933 | 851 / 852 |
| Initial | 12,000 | 1,248 / 1,592 | 663 / 744 |
| Repeat | 9,000 | 1,686 / 1,961 | 850 / 852 |
| Repeat | 12,000 | 1,307 / 1,609 | 656 / 746 |

Every pair gained timely sparse and broad responses, and every
all-offer p99 ratio improved. The initial run passed every
guard. The repeat failed one peak-heap guard at 12,000/s:
25,464,120 versus 22,555,936 sampled bytes (+12.9%;
guard +10%). Peak was sampled Go objects, not process RSS;
the experiment does not attribute the difference to a
particular allocation or reclamation phase. Deadline misses
remain at high load.

The source checks reject sequence gaps, duplicates within a
batch, cutoff regression, unbuildable packed term counts and
future timestamps before mutation. A concurrent race check
copied snapshots while 64 batches were accepted, with no
mixed-generation copy or lost latest revision. Loaded ownership
stayed within the prior index and dense-table budgets; the
directed guards exercised the capacity boundary.

**Decision:** retain mutation folding as a lab correctness
component; keep the full-snapshot lab comparator and runtime
defaults unchanged. The in-memory source is not a journal:
there is no crash replay, durable receipt, or multi-writer
source contract. A storage-backed next step needs these
properties as well as an independently reproduced heap bound.
No held-out outcomes or production changes.

Replay offline: `node run.mjs NEW_OUTPUT`; set
`EF_REBUILD_REPEAT=1` for the second layout block. Rescore
with `node ../goal5-posting-rebuild-v1/score.mjs NEW_OUTPUT/timings.jsonl`.
