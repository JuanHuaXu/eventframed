# Bound SQLite receipt journal with Flat under varied load

Both arms use exact Flat at 640 or 960 fresh records. One ready and one
delayed tape per size; paired capture/recall/audit offers, session IDs,
predeclared synthetic targets, timing phases and common audit anchor.
Replace prior collided target with fresh, distinct hash buckets in
both arms. Offer 40 Captures/s, 100 Recalls/s and 96 audits per wave.
Keep 100 ms foreground and 20 ms audit deadlines with all offers in
the denominator. Compare ready and delayed arms separately.

SQLite is FULL synchronous with a DELETE journal and one connection.
Keep the same journal stripe and snapshot read lock through commit;
the candidate does not weaken authority or change publication order.
Bind the sidecar to the corpus and refuse missing, foreign, or implicit
fallback modes. Reopen and verify real acknowledged journals,
application order, duplicate replay, exact candidate scores, and source
eligibility. Repeat binding/stale/conflict checks in the race build.

Component: more timely audits on at least one ordinary tape with no
ordinary paired loss, no lost recoverable heads or eventual applies,
no more than 3 ms paired p95 harm on either route, and no packed target
loss. Full ready gate: 96/96 audit, 40/40 Capture and at least 99/100
Recall in every ready wave. Retain the absolute gate on delayed tapes
without promoting their physical ceiling. Compare lock overlap as
mechanism evidence, not an estimate of removable wall time.
