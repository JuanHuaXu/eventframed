# Goal 8: Mixed load during restart catch-up

Compare full drain and staged readiness over an actual eight-row
SIGKILL backlog in mirrored A/B/B/A order, in ordinary and race builds.
This changes only the benchmark harness; the policies come from
`18787c44`. At the first successful HTTP readiness response, release
96 jittered Captures at a nominal 40/sec and 400 Recalls at 100/sec.
Use identical offsets and the same fixed, independently frozen Recall
answers in both arms. Alternate a cutoff with eight old rows and one
with three. New Captures have timestamps later than either cutoff.
An incorrect successful response fails the test. Require exact retirement
and duplicate receipts for every acknowledged new Capture.

Measure process exit to readiness and first fresh acknowledgment.
For the staged arm, attribute offered requests to the catch-up cohort
when their scheduled time precedes the worker log confirming retirement
of the final old placement. This timestamp is an observer bound, not a
measurement of a user's exact seat in the queue. Also report the full
offer counts: 96 timely Captures and at least 396 timely Recalls,
using the existing 100 ms gates, and at most eight catch-up images.

Leave background audits enabled and report their admitted, completed,
stale, failed, and dropped counts plus enqueue-to-completion p95 and
maximum for completed jobs. The daemon verifies all old receipts and
historical visibility after the measured workload. The four-second
fixture is not a long-duration capacity or power-loss test.

Run `bash run.sh /existing/output` with cached dependencies. No
network service outside the isolated Unix socket, no production data,
and no production or baseline changes.
