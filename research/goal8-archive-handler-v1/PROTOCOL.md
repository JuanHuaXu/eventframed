# Qualify the archive adapter through actual service and API handlers

Build pinned EventFramed with the isolated archive backend and private
native patch. Only the test binary has this wiring. Use the actual
Capture, Recall, health, and fuzz-queue handlers through in-process HTTP
dispatch inside independently executed children. There is no TCP/Unix
listener, OpenClaw call, or production configuration. Unrelated routes
are not exposed and the fixture admits only one synthetic tenant.

Use a nonblocking owner lock around the scratch root. Bind the real
service embedding and policy. Capture uses the real request idempotency
digest and a checked archive receipt. Recall pins visibility through
nomination, ranking, packing and checked journal publication. Bound
journals in the same scratch authority with the standard snapshot
compatibility predicate. Audit uses the service's real background fuzz
worker and exact vector hydration. These are narrow adapter contracts,
not implementation of every EventStore mutation on archive storage.

Seed 24 turns through Capture, require a capacity refusal without
issuing a receipt, and verify historical Recall and a completed audit.
SIGKILL after publishing the archive route. Reap the owner and launch
a fresh child, verify exact receipts, original journal, packed cutoff
results, a fresh Capture, conflict detection, and completed audit.
Require the background retirement to finish. Measure from child reap
to readiness and new ACK witnesses observed through stdout; this
includes exec but not network transport.
Check the adapter's checked journal boundary with a held view: a
post-pin ingest strictly after the cutoff is compatible, but a
post-pin backdated ingest at the cutoff makes the old journal stale.

In another root inject deferred cleanup failure following a real
fresh ACK. Require 503 on health, Capture and Recall. The failed
owner explicitly exits after fencing and closing; the test supervisor
reaps it and launches another process that must replay revision 25
and acknowledge revision 26. Verify no simultaneous writer, and
retain clean race and ordinary runs. This does not establish automatic
exit wiring in the shipping supervisor, a load/SLO comparison,
power-loss safety, or full deployment.
