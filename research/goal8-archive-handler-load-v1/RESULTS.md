# Goal 8: The loaded handler path does not meet the race serving gate

All eight blocks reached the same 104-receipt post-commit cut.
Independent processes reopened exact state, and final reopen verified
every acknowledged record and route. Every successful Recall had
the expected nomination count and a verified durable journal. Both
targeted Go suites passed without race reports; the performance
gates are a separate result.

| Build / policy | Exit to first ACK | Timely resumed Capture / 160 | Timely resumed Recall / 400 |
| --- | ---: | ---: | ---: |
| Ordinary eager | 76.34--77.96 ms | 160, 160 | 397, 398 |
| Ordinary staged | 42.16--45.50 ms | 160, 160 | 396, 396 |
| Race eager | 170.47--173.22 ms | 70, 74 | 6, 6 |
| Race staged | 133.07--133.37 ms | 84, 110 | 6, 6 |

Staging shortened first ACK, but did not meet the race 100 ms startup
target. The race staged arms eventually acknowledged all 160
Captures. Eager acknowledged 152 and 154. Final row counts tracked
acknowledgments, not the offered load. All 300 historical Recalls
were timely in each ordinary arm; ordinary misses were live-cutoff
requests. In the race staged arms, Recall returned only 144 and 147
packets. The other offers included 242--246 queue refusals and 10--11
live snapshot conflicts, with no historical conflicts. No live-cutoff
race request met deadline. Successful Recall p99 was 875--904 ms in
staged and 779--797 ms in eager; those percentiles exclude refusals.

## Background audits

The real queue behaved differently from the storage-harness audit.
Ordinary staged resumed arms recorded 124--130 completions, 83--89
stale outcomes and 56 drops each. Completed audit p95 was 4.91--6.99
ms; stale outcomes had 135--142 ms p95. In all resumed race arms,
four audits were accepted, all became stale, and zero completed.
Staged dropped 138--141 jobs and the four stale jobs were about 4.2
seconds old at termination. Deduplicated demand is separate. The
existing worker only dequeues when no Recall is active; this result
is consistent with starvation at that gate, but the run did not
count idle opportunities. Do not equate terminal accounting with
fresh useful work.

**Decision: no baseline promotion.** Staged startup remains a relative
win but the native harness success did not transfer to this adapter
and full service path. Next attribute original-offer latency across
worker queueing, pinned nomination, ranking and exact journal
publication, including shared owner-lock wait and synchronous commits.
Instrument the actual audit start decision, then test a bounded start
policy without weakening snapshot validity. The benchmark is
in-process handler dispatch in fresh children; no shipping command,
external transport, or production claim follows.
