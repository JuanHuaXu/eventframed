# A direct time-zone lookup beats guarded memory packing

In a 1,152-case civil-time fixture, the task was to return the UTC
offset used by the host for a specified zone and instant. The
planner's outputs were frozen before a separate macOS date process
produced each outcome. The Go archive and host rules both derive
from IANA; the target is host behavior, not independent ground truth.

| Method | Correct / 1,152 | Recovered vs stock | Harmed vs stock |
| --- | ---: | ---: | ---: |
| Stock packet | 777 | 0 | 0 |
| Lexical representative | 645 | 354 | 486 |
| Exact-scope contrast | 1,113 | 352 | 16 |
| Direct pinned lookup | 1,134 | 373 | 16 |

The pinned archive disagreed with the host on 18 cases. In 21 cases
neither memory candidate was correct. Direct lookup does not have
that candidate ceiling, but is still vulnerable to rule mismatch.
Binding a claim to an exact source and time does not prove that
the source is current for the target environment.

Warm lookup took 51.66 to 53.10 ns/op, versus 2.498 to 2.785
microseconds/op for the warm guarded selection in this microbenchmark.
Parsing the archive from bytes already in memory took about 214
microseconds. The separate outcome-label process took 0.835 ms
per call at the median, including process overhead; that cost is
not part of the Go forecast. The directed scope test passed with
race instrumentation. These are not end-to-end agent timings.

**Decision:** no baseline change. Use direct lookup for this task
when a suitable rule source exists. Retain exact-scope contrast as
a research lead where no direct executable answer is available,
not as a zero-harm policy. No agent answered these tasks; this
does not close the untouched agent-outcome criterion.

Run `node score.mjs .` to rescore the bundled artifacts or
`sh run.sh FRESH_OUTPUT_DIR` on macOS to acquire fresh host labels.
A rerun's answers may change as either rule source changes.
