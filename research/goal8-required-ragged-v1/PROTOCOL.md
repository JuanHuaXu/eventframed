# Required compaction at the unchanged image cap

Compare the existing eight-slot lab policy with the same policy
allowing a noncanonical pair on the required path. Use control/
required/required/control order in both builds. Each starts at real
eight-row full-backlog SIGKILL and uses the same 96 then 160 Capture
workload and 400 Recalls during each wave, with audits. Keep the
existing caps and staged restart dependencies.

Use a canonical merge first. When none exists on the required path,
record the sorted frozen sizes and hot size. Only merge the two
smallest eligible frozen groups, each at least two rows and together
at most 16; otherwise fail closed. Reuse the existing atomic merge,
checked publication and source retirement. Do not change early credit,
placement wakeups, audit policy, or segment cap.

Run a focused before/during/after manifest process-death matrix through
the required selector using a 2+4 fixture and an excluded hot image.
Verify atomic manifest selection, exact vectors and payloads, old
receipt replay, and orphan reconciliation. This small fixture tests
the commit route; the longer daemon run tests the real 20-image cap.

Report hard stops even with all offers timely. Preserve the at-cap
layout, selected source sizes, retirement/replay, audit terminal state,
and both serving targets. No baseline promotion unless the full
repeated gate passes without slowing restart.
