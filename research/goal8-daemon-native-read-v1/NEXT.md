# Separate search work from the two remaining fences

Keep exact native row binding, bounded leases, and the fresh epoch control.
The pinned scan bypasses the live collection hydration path, but cold view
construction and the fresh-decision read fence can still queue with Capture.
The durable receipt remains a separate fence. Timed offers alone cannot
attribute a tail miss to any one of these stages.

First use low-overhead phase accounting with uninstrumented controls. If
decision binding waits dominate after the view is warm, test publishing one
immutable token containing the eligible-view identity, graph and decision
snapshot at the durable Capture boundary. After each scan, read that single
token, refuse stale or retired identities, and keep the durable receipt
validation unchanged. A late backfill or retirement must force retry rather
than encode the old view as current. A future-only Capture may keep the same
view but must publish the fresh epoch. Ambiguous commits and non-Capture
semantic mutations must clear the token or publish their verified successor.

If receipt waiting dominates instead, compare bounded receipt admission and
writer publication as a separate intervention. Do not move acknowledgments
before durable publication or treat diagnostics on two waits as additive
latency savings. Keep a direct no-view control and test novel query vectors,
independent availability patterns, and capacity-limit admission behavior.
