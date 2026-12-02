# Repeated archive replacement with concurrent vector lookup and audits

Use the pinned EventFramed native Store and the checkpointed batch patch
in an isolated harness. All modes have three reusable eight-row append
paths, up to twelve retained 16-row archives, one optional prepared file,
eight preloaded Captures and the same ordered receipt publication. The
bounded test retains the full corpus. It does not consolidate already
retained archives, claim a byte cap, or run indefinitely.

Rotate a full active slot into frozen and one empty slot into active in a
checked manifest commit. Once two slots are frozen, verify their native
inventory, build and independently reopen a replacement, then redirect
the 16 receipts atomically. Pins obtained before publication keep old
handles; newer pins use the redirected paths. Only reuse sources after
the old pins drain. Compare serial rebuild, batch rebuild, and batch with
one prepared spare per pair. Include preparation in measured cycle time,
plus validation, publication, waits and recreation of the other slot.
No artificial credit or capacity increase between arms.

Run two mirrored blocks per mode and build. Offer 160 Captures at 40/s
and 400 native vector Recall operations at 100/s. Bounded queues and a
100 ms Capture admission budget count unadmitted offers separately from
late ACKs. Three quarters of Recall offers use the eighth seed's cutoff;
the remaining quarter use a fixed future ceiling with a pinned visible
revision set. Search each applicable native file and require all eligible
hits after filtering by the pinned manifest, not ranking equivalence to
an end-to-end reranker. Offer one bounded background payload/vector audit
every eight Recall offers; count rejected and completed demand.

End after the worker drains complete pairs. Close and independently
reopen the complete catalog; verify every acknowledged record and its
original route and receipt, with a duplicate retry through admission.
Measure checked reopen, not exit-to-first-ACK. The earlier separate
component has process-death cuts; this integrated test does not repeat
them. No HTTP, full service Recall, daemon audit semantics, new crash
coverage, or production change is implied.

The follow-up is a separate mirrored replay of the combined mode with
and without admission-pinned cutoff pruning. Only skip a native file
when the pinned manifest has no eligible row for that request. Retain
the same eligibility oracle, accounting, and receipt checks. Because
this was motivated by the base result, label it a design follow-up,
not untouched confirmation. Run with the second runner argument
`cutoff`; omit it to reconstruct the initial three-mode design.
