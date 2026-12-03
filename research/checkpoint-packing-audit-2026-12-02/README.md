# Packing and audit research checkpoint

This research-only branch preserves isolated synthetic and public-rule
experiments after the [durable audit handoff checkpoint](https://github.com/JuanHuaXu/eventframed/tree/research/audit-handoff-2026-12-02).
It does not change the daemon, production, or the serving baseline.

| Study | Decision and evidence |
| --- | --- |
| [Source timing](../goal6-source-timing-bound-v1/RESULTS.md), [all-ready control](../goal6-ready-control-v1/RESULTS.md), [application phases](../goal6-first-batch-phases-v1/RESULTS.md) | Source availability and FIFO reduce the achievable freshness ceiling; removing source waits does not remove all misses. |
| [Writer ownership](../goal6-durable-audit-owner-v1/RESULTS.md), [Capture phases](../goal6-capture-put-phases-v1/RESULTS.md), [native transaction stages](../goal6-native-commit-stages-v1/RESULTS.md) | Preparation and synchronous WAL both overlap audit waits. Attribution does not show that the measured time can be removed. |
| [Exact Flat](../goal6-flat-audit-rescue-v1/RESULTS.md), [growth](../goal6-flat-growth-v1/RESULTS.md), [split SQLite journal](../goal6-flat-split-journal-v1/RESULTS.md) | Keep the small-corpus comparator and bound receipt protocol; no promotion. |
| [Frozen packet parity](../goal6-frozen-journal-parity-v1/RESULTS.md), [loaded stable parity](../goal6-loaded-stable-parity-v1/RESULTS.md) | Stable ties recover deterministic parity at matched state but lose packed targets. Use as a diagnostic, not a relevance policy. |
| [Target-stage tracing](../goal5-tied-target-stages-v1/RESULTS.md), [rooted corroboration](../goal5-rooted-pack-proof-v1/RESULTS.md) | Keep as-of scope and root deduplication checks. Neither lexical authority nor multiple registered roots safely resolve the tied boundary. |
| [Civil-time offsets](../goal5-civil-offset-outcomes-v1/RESULTS.md) | An exact-scope check improved packing on public-rule outcomes, but direct lookup was both more accurate and cheaper. Retain the check as feedstock, not a serving change. |

Start with each study's protocol and archived scorer. Full reruns need
the pinned Go dependencies available locally. Runs that resolve
`c0158411` also need the public `research/lineage-booking-2026-12-02`
branch fetched (ordinary non-single-branch clones already include it).
Timing reruns are not independent confirmation. None establishes
untouched agent-task utility, production readiness, or a completed
research goal.
