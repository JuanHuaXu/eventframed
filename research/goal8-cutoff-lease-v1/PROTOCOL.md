# Goal 8: Release append-only leases on cutoff exclusion

Use the two-wave full-backlog restart with identical timing probes in
all arms. Compare the original lease with the candidate in historical
and 25%-live mixed traffic, mirrored over both ordinary and race
builds. Keep 2 ms reclaim polling, staged restart, idle compaction,
jittered Captures at 40/sec and Recalls at 100/sec with audits.

The candidate acts only on a retired epoch under the router mutex and
only when its Recall readers are fully accounted for. Each explicit
cutoff must strictly precede every committed append availability time.
Current, missing, equal and incomplete cutoffs keep their pins. Release
the append callback off-lock without releasing sealed pins or closing
the view. Future requests cannot acquire a retired epoch.

Audit boundary: the registered callback is conditional on detached
audits. Recall snapshots and copies audit inputs synchronously using the
same cutoff before enqueueing. Accepted detached workers decode the
byte copy and perform only the immutable snapshot check against the view;
they do not perform a later append lookup. Record detached uses and
completed audits. This contract does not extend to non-detached work.

Use a deterministic storage guard for an old reader with a live/equal
reader present, an unknown cutoff, incomplete accounting and a current
route. Then allow the old retired reader alone to release, remove the
append copy, verify exact old search, and check the sealed lease remains
pinned. Verify the usual crash/replay/Recall gates and that the candidate
is exercised in both workloads. Do not promote without both serving
waves passing across both workloads.

Run `bash run.sh /existing/output` with pinned cached dependencies.
No production deployment or public Git changes.
