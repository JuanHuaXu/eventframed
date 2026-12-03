# Owned historical batches cut scans but missed foreground non-inferiority

The ordinary screen and replay used real LibraVDB storage with
40 scheduled mutations/s, 100 live native searches/s, and
12 already-ready audit batches/s. Two data seeds were tested
with each of two synthetic overlap shapes. A separate race subset
checked one dense block. Every returned audit projection was
matched against the ledger reconstructed at its own committed
LSN after the wave. Visibility checks included deletion, cutoff,
collection scope, and comparing positions before and after a
delete without reusing a verdict across positions.

| Per 12-projection audit batch | Separate scans | Exact-key deduplication | Owned bounded copy |
| --- | ---: | ---: | ---: |
| Sparse, 12 exact keys | 12 | 12 | 2 |
| Dense, 4 exact keys | 12 | 4 | 2 |

The owned arm reduced pin-occupancy p95 in every ordinary block
in both runs, from 0.81-2.89 ms for separate reads to 0.24-0.55 ms.
It released its pin before scoring. Pin time excludes commit
resolution before successful pin acquisition. Owned did not
always lower audit p95; observed bounds were low in all arms.
Across both ordinary and race runs, all 1,200 mutations and
3,000 native searches met 100 ms, and all 360 audit batches
met 20 ms. The ledger checked 4,320 audit projections.
In the ordinary replay, the extra capacity and malformed-row
tests failed closed and left no leases behind.

Both reuse arms missed the predeclared joint gate in both runs.
For example, in the dense 83123 block, owned native-search p99 was
12.25 versus 11.29 ms in the first run and 12.36 versus 11.08 ms
on replay. Exact-key mutation p99 was 14.34 versus 13.40 ms and
15.68 versus 14.52 ms. Those exceed the 5% allowance. These
one-second waves cannot establish the causal bottleneck or a
production tail distribution, but they do rule out promotion
from this evidence. Race timings are not release timings.

**Decision:** keep the owned bounded-copy path as a verified
scan and pin reduction. Do not make it a serving default. The
next test should preserve all offers and independently vary
foreground pressure and admission timing; it must not hide
late audits by excluding refusals. This is a native historical
read test, not an HTTP Capture/Recall test, a durable audit
queue qualification, or independent split evidence.

The archive contains the original timing screen and a fresh
same-seed replay with added capacity and malformed-row checks.
Verify with `node score.mjs | diff -u summary.json -`. Rebuild
and run with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`,
which uses pinned source, local modules and a disposable Go cache.
Commit timings and exact admission positions may vary.
