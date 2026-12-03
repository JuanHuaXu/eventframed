# A fair queue recovered backup admission, not serving promotion

All twenty ordinary waves met the absolute 100 ms serving and
20 ms audit deadlines. Every sealed backup reopened with the
checked corpus prefix and exact acknowledged receipts. The
directed writer-priority, canceled-waiter, and release-on-inner-miss
tests passed. No cancellation was allowed to acquire a fence later.

| Mode | On-time restored | Joint ordinary gates | Successful outer hold max |
| --- | ---: | ---: | ---: |
| Single-sidecar timer | 24/24 | 1/4 | 0.79 ms |
| Generation, blocking on both locks | 24/24 | 3/4 | 5.69 ms |
| Generation, queued 25 ms | 23/24 | 1/4 | 1.08 ms |
| Generation, queued 50 ms | 24/24 | 2/4 | 0.98 ms |

All generation arms use the same weighted corpus gate. The
25 ms queue restored eleven of twelve clustered offers,
versus none in the earlier polling screen; the 50 ms queue
restored all twelve. Polling is a historical comparison,
not a concurrent control. The two queued arms measured no
blocking inner wait while holding the outer fence; their
maximum measured waits in the outer queue were 19.37 and
29.69 ms among successful attempts. The 25 ms arm refused
one before creating a stage.

Avoiding the nested wait did not improve the full joint result
over the same-primitive blocking control. For clustered seed
905417, Recall p99 was 42.48 ms without backup, 44.44 ms with
blocking proof, 47.05 ms at 25 ms and 45.89 ms at 50 ms.
A shorter successful hold does not account for queueing while
waiting, or for repeated admission probes. This is not proof
those probes alone explain the serving regression.

The clustered race replay reported no data race. It restored
6/6 with blocking or 50 ms admission and 5/6 at 25 ms. Its
no-backup arm itself missed 139 Capture and 477 Recall
deadlines, so these are correctness checks, not release timings.

**Decision:** keep the cancellation and priority mechanism as
a liveness component. Neither queue budget merits promotion.
The blocking generation arm is a matched control, not a
serving default. Trace rotation's initial handoff and final
authority publication separately under load, rather than
changing the deadline again. Check whether the final durable
publication can move outside the receipt mutex without early
proof or authority regression. No shipping or production change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
