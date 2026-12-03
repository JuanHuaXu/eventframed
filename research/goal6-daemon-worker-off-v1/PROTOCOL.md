# Worker-off comparison with nested Recall attribution

Re-use the 24-second synthetic daemon schedule with 40 Captures/s,
100 Recalls/s, 12 historical reads/s and 40 rotations at a fixed
historical cutoff. Use an isolated Unix socket, local hash
embeddings, fixed compaction and no backup. Compare worker-off
against the eight-slot cutoff-witness idle-wake candidate. Both
arms still build the same low-certainty nominations. Worker-off
refuses them before queue admission and cannot start work. That
arm removes execution and admission, not nomination cost.

Cross each worker mode with request tracing on/off, repeat with
reverse order. Use untraced runs for paired serving comparison.
Do not compare trace arms as if they were an uninstrumented
benchmark. A trace passes its perturbation screen if Capture,
Recall and historical read p99 rise by at most 5% and miss counts
do not increase versus its matched untraced run. Retain all arms
even when the screen fails. Compare absolute 100 ms Capture and
Recall, 20 ms historical reads, and 100 ms restart to the first
fresh durable Capture. Keep the original offer times and
durable replay/offline historical journal checks.

Partition the inherited candidate/state timer into candidate
construction before graph read, graph lookup, snapshot read,
selection and omitted-influence reads, residual loading, and
unassigned state/score work. Construction includes any
composition checks; residual loading includes its parallel
fan-out and awaits completion. Neither is a CPU-only measure.
Unassigned time includes scoring, sorting, and any certificate
or posterior checks not in the named intervals. The scorer
requires the nested intervals to fit inside the parent. Carry
the existing journal-fence, SQLite commit and nested sync
markers forward. Report whole-wave medians and conditional
medians among each wave's 24 slowest successful ordinary
Recalls; phase medians are not additive effects. No change to
retrieval, policy, validators, application outputs or timing
deadlines. No live agent/provider calls or production changes.
