# Trace the first grouped Capture through native commit

Re-use the loaded native checkpoint study: coherent graph reads,
ordinary journal admission, grouped Capture, eight-slot idle wake,
40 Capture/s, 100 Recall/s, 12 historical reads/s, and 40 rotations
per 24-second wave. Cross the 18.250 s native checkpoint with
replacement-process tracing off/on in two counter-ordered repeats.
The light case is not a substitute for this loaded cut. Keep the
same crash boundary, exact replay, cutoff and journal checks.

Timestamp the first fresh Capture in the replacement daemon:
handler entry, metadata preparation, queue handoff, worker
pickup, writer/event fence acquired, native transaction start,
transaction state, prepared deltas, fallback index construction,
durable storage, index publication, group snapshot publication,
and the returned receipt. Inside durable storage separate WAL
append, WAL sync and the conditional automatic checkpoint call.
The last timer does not itself establish a checkpoint ran.
Use the child's monotonic clock for adjacent intervals and keep
reap-to-first ACK on the parent clock. No timing markers during
loaded preparation, no readiness changes, no deferred durability.

The scorer preserves original offer deadlines and the preceding
maintenance-time charge. It verifies the new timestamp order
and nesting before forwarding the original fields to the pinned
checkpoint scorer. Report trace/control perturbation and keep all
misses. A measured aggregate index stage is not evidence of a
particular collection, CPU function or safe removal. No agent,
provider or production use.
