# Goal 8: Private single sync shortens the batch cycle, not every wait

In the staged restart workload with 40 Capture/s, 100 Recall/s and background
audits, the two controls and two candidates had identical same-clock probes.
All four ordinary arms met both gates and did not form eight-row batches.
All race arms met the first-wave Capture gate and 400/400 timely exact Recall
in both waves.

| Resumed race arm | Eight-row releases | Seal start to release, median | Timely Capture / 160 | Late ACK | Busy |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 12 | 62.69 ms | 134 | 24 | 2 |
| Candidate 1 | 11 | 53.75 ms | 139 | 19 | 2 |
| Candidate 2 | 11 | 55.36 ms | 137 | 21 | 1 |
| Control 2 | 11 | 62.84 ms | 127 | 29 | 4 |

Each observed eight-row marker joins to one worker step and its reclaim
phase. The seal-to-marker median was 12--14% lower than the corresponding
outside control. Median seal time was 30.36--30.67 ms in candidates versus
33.78--35.36 ms in controls; the narrower close measure was 3.70--3.82 ms
versus 7.12--7.84 ms. Reclaim medians also fell, while seal publication
medians did not. These per-phase medians are not additive. Only the close
policy changed, but the observed phase differences are not independent
effects and the dynamically formed batches differ between runs.

Median first-full-to-release for late ACKs was 68.85--74.66 ms in candidates
versus 70.20--72.86 ms in controls; it did not uniformly improve. All 40
candidate late ACKs saw a marker, and 31 were already beyond deadline by
receipt-ready. The three candidate busy responses saw no marker before
admission ended. Some full intervals also overlapped compaction publication
or retirement before sealing. A shorter seal-to-release path does not
remove time before sealing or between the release and subsequent admission.

Candidate Recall p99 was 33.64--34.08 ms versus 33.99--35.69 ms in controls.
All accepted audits completed; race audit age p95 was 34.84--37.16 ms in
candidates versus 34.84--35.77 ms in controls. Race exit-to-first-fresh-ACK
was 117.63--118.47 ms versus 117.82--119.14 ms. No restart bound or general
non-inferiority claim follows. Both targeted suites, parity, all process cuts,
the injected failure, replay and image limits passed without a race report.

**Decision: retain as feedstock, without a baseline change.** The same-probe
run improved both batch-cycle medians and Capture counts, whereas the
previous no-Capture-probe run's candidate counts fell between its two
controls. Neither run met the joint deadline or tested power-loss semantics.
The next rescue should shrink the placement dependency that precedes
release, not just tune waiter timing. One design to screen is bounded
append-lane handoff: freeze a full lane at a durable frontier and switch
admission to a prepared empty lane, rather than waiting to build, publish
and retire an image before issuing the first slot. Keep a durable byte/row
limit across lanes, exact receipt routing, bounded retained state on
restart, and a fail-closed recovery contract. It is a separate, untested
design, not permission to release credit early on the current lane.
