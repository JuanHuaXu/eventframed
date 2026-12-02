# Goal 8: Staged startup at a verified free slot

Compare two full-drain and two staged-start arms in ABBA order, with
eight acknowledged append rows at a real SIGKILL, in each build. The
same physical cap and opportunistic placement policy apply to both.
In the staged arm, reconcile sealed images, validate the committed
append intent against its stored digest, decoded payload and vector,
publish the view, and run placement until there is real admission
capacity. Fail closed if capacity cannot be verified. Continue using
the original worker for remaining placement. Uncommitted intents
are excluded from the view but still count toward physical capacity.

Measure exit to successful HTTP readiness and then to a fresh
Capture acknowledgment. Hold other test traffic until this probe,
then verify all old rows reach retired state with original receipts
and matching current and historical Recall. A separate deterministic
witness parks the worker at the first unplaced row after readiness
and demands an actual fresh ACK with four old rows still in append;
verify current and historical Recall at that same point and exclude
the witness timings from the comparison. Corrupt one committed
intent in a separate fixture and require startup refusal before the
socket opens. The process-death case does not simulate power loss.

This run tests restart and first Capture, not the jittered 40/sec
serving gate or long-running concurrent drain. Production and
the published baseline are unchanged. Replay with
`bash run.sh /existing/output` and pinned cached dependencies.
