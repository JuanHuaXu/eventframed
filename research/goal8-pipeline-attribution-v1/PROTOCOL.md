# Goal 8: Explain the pipeline's publication and reclaim overhead

Replay serial and one-slot seal preparation in mirrored order and
both builds using the same two-wave full-backlog mixed-cutoff load
as `b9cd0a19`. No serving or durability policy changes. Give both arms
the same extra timing probes. Continue grading serving, exact Recall,
receipt replay, active image cap, and audit outcomes independently.

Split publication into waiting for its mutex, pinning the view, creating
the runtime and binding the route. Distinguish Capture, seal, compaction
and fuse callers. Split router sweeping into lock wait, scan/bookkeeping,
early release, terminal runtime close and final release. Retain the
existing reclaim and storage commit probes. Include completed spans
started in the 2,475 ms Capture window. Report time per call as well
as totals where work counts differ. Most measurements are nested;
do not sum sweep into reclaim again, or infer latency causality from
wall-duration sums. These are diagnostic runs with measurement overhead.

Run `bash run.sh /existing/output` with pinned cached dependencies.
Production and public Git are unchanged.
