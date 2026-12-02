# Goal 8: Ready eight-row batches improve resumed Capture, but slow race startup

Both arms kept eight append slots, the same 20-image cap and required
compaction fallback. All four ordinary runs met both deadlines in both
waves. Each ordinary candidate selected eight once, for the old backlog
before readiness, and did not select eight during live serving.

| Race arm | First-wave timely Capture / 96 | Resumed timely Capture / 160 | Resumed ACK / 160 | Timely valid resumed Recall / 400 | Eight-row batches in resumed window |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 96 | 78 | 115 | 399 | 0 |
| Eight 1 | 96 | 92 | 120 | 396 | 6 |
| Eight 2 | 95 | 96 | 123 | 400 | 6 |
| Control 2 | 96 | 83 | 122 | 400 | 0 |

The race candidates completed eight width-eight batches each across
the two waves and restart. Six per candidate were in the resumed
four-second window. Sampled reclaimed rows were 114 and 118 versus
110 and 114 for the controls; sampled reclaim time per row fell to
10.0--10.6 ms from 11.3--11.5 ms. These are completed-stage durations,
not causal effects isolated from changes in placed-image layout.

Race exit-to-ready rose from 100.8--102.3 ms to 113.2--113.9 ms.
Exit-to-first fresh ACK rose from 117.6--117.9 ms to 122.1--122.8 ms.
Ordinary exit-to-first ACK was 64.8--70.8 ms versus 74.5--77.4 ms.
These small cohorts do not establish restart non-inferiority. The
candidate armed both staged startup and live placement, so the
serving gain is not isolated from the changed startup layout.

All old backlog receipts and all fresh ACKs replayed exactly and
retired. All accepted audits completed, successful Recall results
met their cutoff checks, and no manifest observation exceeded 20
images or 16 rows in an image. The focused process-death matrix
passed six cuts in each build. It verified exact payloads and vectors,
per-row marker/native state, ninth-offer refusal, receipt replay, and
that partial frontiers did not select eight. No race reports. This
does not establish power-loss durability.

**Decision: retain as component feedstock, no baseline change.**
Repeat with larger batches allowed only in the background worker
after verified startup. Keep the same startup path and initial
layout in both arms; test whether resumed throughput improves
without the observed restart penalty. Do not add a wait-for-eight
policy or increase the queue limits.
