# Exact Flat clears the all-ready gate at 128 and 320 events

**Advance Flat as the small, fresh-corpus, all-ready lab comparator.**
Do not replace HNSW in EventFramed or extrapolate to deployed corpora.
Each ordinary arm offered 384 audits, 160 Captures and 400 Recalls.

| Ordinary measurement | HNSW | Flat |
| --- | ---: | ---: |
| Audits within 20 ms | 344/384 | 384/384 |
| Whole waves passing | 1/4 | 4/4 |
| Captures within 100 ms | 160/160 | 160/160 |
| Recalls within 100 ms | 400/400 | 400/400 |
| Pre-engine time per Capture, per-wave mean | 4.647-9.387 ms | 0.332-0.389 ms |
| Capture p95 by wave | 13.314-20.901 ms | 7.072-9.863 ms |
| Loaded historical Recall p95 by wave | 19.055-45.966 ms | 13.618-15.665 ms |
| Exact-score probes after reopen | 96/96 | 96/96 |

All ordinary audits eventually applied and replayed exactly once.
Both indexes matched brute-force scores within tolerance on historical
and live probes, with ties treated as equivalent; this is not packed
answer parity. Unloaded historical raw-search p95 ranged 0.426-0.834
ms for Flat and 0.505-0.543 ms for HNSW. Thus better loaded Recall
does not imply a faster standalone historical search. All tested
stores reopened with the chosen index, expected receipts and
posterior versions. Reopen timing is not a first-write-ack benchmark.

Under race instrumentation, Flat kept all 160 Captures and 80 Recalls
within 100 ms versus 6 Captures and 2 Recalls for HNSW. Flat applied all
384 audits eventually versus 310, but neither arm met 20 ms on any
audit. Both passed all 96 exact-score probes and the directed
authenticity, recovery and disposition checks. These are stress
results, not release timing.

This comparison covers ready sources only. It does not repair
the fixed deadline when evidence arrives too late, qualify migration
or recoverability beyond the fixtures, or prove serving at scale.
Next test: sweep fresh larger corpora with outcome-relevant queries,
carry exact as-of and packing guards, and identify the point where
Flat's longer scans erase its shorter writer hold.

Run `bash run.sh FRESH_OUTPUT_DIR` and `node score.mjs FRESH_OUTPUT_DIR`.
The bundled gzip logs reproduce the archived summary.
