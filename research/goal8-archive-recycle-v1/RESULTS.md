# Goal 8: Archive redirection makes source reuse safe in the fixture

The component built and independently reopened a 16-row replacement
from two eight-row sources. An atomic route change made it the history
source for new views without changing the 16 old receipt IDs, digests
or revisions. A pre-publication view continued to read through the
original handles and blocked source-zero reuse. Once it released,
source zero was closed, removed, recreated as an empty store, and
accepted revision 17. A view pinned to the new archive did not block
that reuse and did not see a revision beyond its own frontier.

| Directed observation | Ordinary | Race-instrumented |
| --- | ---: | ---: |
| Serial durable replacement, proof and route commit | 140.96 ms | 182.19 ms |
| Close, recreate and publish source-zero spare | 40.89 ms | 41.39 ms |
| Checked reopen of the recycled layout | 7.90 ms | 15.58 ms |

These are single experiment observations, not p99s, a matched restart
comparison, or a mixed-load result. Eight rows arrive in 200 ms at
40/s. The observed serial merge and recycle together took about 182 ms
ordinary and 224 ms under race instrumentation, before accounting for
reader delay, concurrent traffic, or scheduling. Serial per-row writes
leave little or no room to depend on this schedule.

All six SIGKILL boundaries passed in both builds. Before replacement
publication, reopening retained the source route and discarded only
the private output. After publication, the replacement was authoritative.
After unlink or recreate, reopening finished the recorded retirement
before the successor could write. After the new native write, recovery
proved the pending revision and replayed it exactly. The missing
published-image test refused startup without retiring the old source.
All 17 exact payload and vector reads and availability cutoffs passed;
both test suites passed with no race report. Power-loss safety is not
established.

**Decision: retain reader-safe redirection and spare recovery, not the
serial build as a serving baseline.** Test one durable batch for the
replacement and a prepared spare outside the admission dependency,
without weakening proof or close semantics. The fixture reused one
physical path once; it did not recycle both sources, run an unbounded
lifecycle, perform vector Recall or audit work, or improve production.
