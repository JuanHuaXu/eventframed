# Goal 8: Binding notification bypasses the gate but does not rescue Capture

Both arms retained exact installed-view reuse and used the same
single-publisher gate. Only the notification arm could wake directly on
a matching bind while the publisher still held the gate.

| Race arm | Timely Capture, first / resumed (each / 96) | Resumed ACK / 96 | Late ACK / busy (resumed) | Exact timely Recall (each wave / 400) | Reuse across both waves (post-gate / notification) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 96 / 68 | 84 | 16 / 12 | 400 / 400 | 53 / 0 |
| Notify 1 | 96 / 60 | 85 | 25 / 11 | 400 / 400 | 0 / 65 |
| Notify 2 | 92 / 65 | 86 | 21 / 10 | 400 / 400 | 0 / 59 |
| Control 2 | 96 / 67 | 84 | 17 / 12 | 400 / 400 | 58 / 0 |

All ordinary runs met both deadlines. Each ordinary candidate used
six notifications. No arm reused a witness before first checking the
gate. Every ACK retired and replayed exactly, and active images stayed
within 20. No Recall was incorrect or late. Accepted audits all finished;
race p95 age was 93--94 ms in candidates and 85--90 ms in controls.
Maximum observed race audit age was lower in candidates (686--702 ms
versus 748--824 ms); this does not establish tail improvement. Race
exit-to-ready was 103--105 ms versus 105--106 ms, with no restart
non-inferiority conclusion from two runs per arm.

In the resumed 2,475 ms window, aggregate Capture wait for publication
or notification was 723--792 ms versus 588--700 ms, and Capture view
pin/build was 789--819 ms versus 630--710 ms. Seal publication wait
was 64--105 ms versus 35--40 ms. Timed reclaim covered 78 rows in
both candidates versus 76 in both controls. These are overlapping
spans with different work counts, not per-request attribution. These
samples do not isolate how early wakeups changed the overall schedule.

The guard passed ordinary and race builds, including a matching bind
under a held gate, wrong digest, duplicate watcher, registration after
binding, retired witness, watch saturation, cancellation and stop.
Existing crash, receipt and pipeline guards passed with no race report.

**Decision: reject notification as a serving rescue; no baseline
change.** Mechanism success and a few fewer busy responses did not
translate into more timely acknowledgments. Do not tune the watcher cap
against these results. First join attribution to individual Capture
offers across both full waves: measure admission wait, native/manifest
commit, post-commit publication wait and response latency separately
for timely ACKs, late ACKs and busy responses. That can distinguish time
spent before a receipt exists from time that a publication rescue could
actually remove.
