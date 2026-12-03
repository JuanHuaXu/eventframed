# Bound SQLite receipts rescue audit timing but do not preserve every packed target

Both ordinary arms used the same Flat index and all 160 Capture and
400 Recall offers per arm met 100 ms. Paired Capture p95 fell
2.044-7.589 ms and Recall p95 fell 4.984-9.209 ms with SQLite.

| Ordinary profile | Native timely audits / 96 | SQLite timely audits / 96 | Native packed targets / 100 | SQLite packed targets / 100 |
| --- | ---: | ---: | ---: | ---: |
| 640 ready | 72 | 96 | 81 | 82 |
| 640 delayed | 16 | 16 | 84 | 83 |
| 960 ready | 96 | 96 | 84 | 85 |
| 960 delayed | 8 | 24 | 83 | 82 |

Both arms eventually applied 382/384 audits and recovered all 46
returning heads (two never returned). SQLite therefore improved the
ordinary ready-source timing gate from one of two to two of two;
neither delayed-source wave met the original 96/96 audit target.
Measured Recall journal overlap in late audit batches fell from
33.079 ms to 0.855 ms summed over the four waves. This compares
realized paths, not the effect of deleting those milliseconds.

Both arms packed 332/400 labeled targets. Of the same 400 offers,
SQLite lost 13 target hits made by Native and gained 13 that
Native missed. Ordered packet IDs agreed on 33/400 offers. New
target words contribute distinct non-cancelling query hash buckets,
but do not guarantee equal packing. Each arm matched all 96
post-reopen exact cosine probes. A successful receipt and an exact
candidate probe do not establish packed-result equivalence.

**Keep the timing component as an isolated comparator; do not
promote.** The all-condition gate fails on paired target losses.
The benchmark does not fix identical posterior and receipt
availability at each Recall, so it cannot identify whether changed
packets are due to scheduling, state or backend semantics. Compare
on frozen, matched as-of states before changing the ranking or
durability rules.

Race stress: neither arm produced a timely audit; both eventually
applied 382/384. Both met 160/160 Capture deadlines. SQLite met
268/400 Recall deadlines versus 317/400 for Native. Bound-sidecar
tests passed: identical receipt replay, conflicting bytes rejected,
future snapshot rejected without persistence, and missing, foreign
and implicit fallback modes rejected. A new abrupt-process crash
campaign was not part of this composition.

Run `bash run.sh FRESH_OUTPUT_DIR` in the research checkout and
`node score.mjs FRESH_OUTPUT_DIR`. The archived gzip logs reproduce
the score including the binding test.
