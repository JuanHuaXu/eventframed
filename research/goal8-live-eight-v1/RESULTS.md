# Goal 8: Live-only batches retain the Capture gain, but miss a Recall gate

Every arm reclaimed the same first four old rows in synchronous
startup. The first successful fresh Capture, revision 9, armed the
background latch afterward in all eight runs. No eight-row retirement
preceded that latch. No ordinary arm selected eight; all ordinary
arms passed both waves.

| Race arm | First-wave timely Capture / 96 | Resumed timely Capture / 160 | Resumed ACK / 160 | Timely valid resumed Recall / 400 | Resumed width-eight batches |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 96 | 81 | 118 | 400 | 0 |
| Live eight 1 | 96 | 94 | 124 | 394 | 6 |
| Live eight 2 | 96 | 93 | 123 | 400 | 6 |
| Control 2 | 96 | 86 | 121 | 400 | 0 |

Timely Capture improved by 13 and 7 offers with the matched startup
path, but both candidates still missed the full Capture target. Sampled
resumed reclaim covered 114 and 118 rows versus 110 and 110 in
controls, at 9.9--10.5 versus 11.5--12.4 ms per sampled row. These
overlapping completed-stage observations do not isolate net owner
time. The first candidate missed the 396 Recall gate by two. All six
late Recalls were valid HTTP 200 responses (101.3--109.2 ms; four live
and two historical). Only one request interval overlapped a sampled
eight-row reclaim interval using host timestamps. This calendar-time
join does not identify the cause of the near-tail cluster.

Race exit-to-ready was 101.1--104.0 ms versus 100.5--104.4 ms; race
exit-to-first fresh ACK was 116.9--123.8 ms versus 120.7--128.9 ms.
The earlier consistent race startup penalty was not reproduced.
Ordinary first fresh ACK was 76.4--76.8 ms versus 65.9--70.5 ms
despite matched startup work and no eight-row batch. Two runs per
arm do not establish restart non-inferiority.

Both Go suites passed, including the live gate and twelve focused
eight-row SIGKILL checks. Every admitted audit completed and every
acknowledged receipt retired and replayed exactly. The image limits
held, and no race was reported. The archived score includes the
startup witness and six-offer Recall join.

**Decision: keep as feedstock; no baseline change.** Larger ready
batches improve Capture in this fixture even with the same startup
path, but the joint gate has not passed. Trace the full Recall tail
per request before another batch-width policy change; distinguish
route and journal waiting from seal, compaction and reclaim timing.
