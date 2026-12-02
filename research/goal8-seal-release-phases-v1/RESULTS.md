# Goal 8: Synchronous private image builds dominate late eight-row seals

The latest same-clock trace added subphases without changing recovery or
serving policy. All ordinary runs met both deadlines and neither traced
ordinary arm encountered full capacity. All race-instrumented arms served
96/96 timely first-wave Captures and 400/400 exact, timely Recalls in each
wave. The resumed Capture result remained below 160/160:

| Race arm | Timely / 160 | Late ACK | Busy |
| --- | ---: | ---: | ---: |
| Control 1 | 133 | 25 | 2 |
| Trace 1 | 138 | 22 | 0 |
| Trace 2 | 135 | 22 | 3 |
| Control 2 | 133 | 24 | 3 |

Each traced late ACK waited for a physical release. The 44 requests shared
17 distinct release markers across the two processes. Forty-three waits
overlapped an eight-row seal; 40 had private image creation as their largest
seal subphase family, three had source revalidation, and one had no seal
overlap. Three queue-full refusals never saw a marker and were scored
separately. The largest unexplained seal overlap was 2.21 microseconds.

| Median overlap per late ACK | Trace 1 | Trace 2 |
| --- | ---: | ---: |
| First full to first physical release | 66.76 ms | 70.49 ms |
| Seal | 32.92 ms | 33.67 ms |
| Private image open/write/close together | 16.25 ms | 16.93 ms |
| Image open | 3.74 ms | 4.60 ms |
| Image write | 5.51 ms | 5.97 ms |
| Image close | 7.72 ms | 6.84 ms |
| Source gathering | 5.45 ms | 5.66 ms |
| Final source revalidation | 3.96 ms | 3.85 ms |
| Both seal owner lock queues together | 0.005 ms | 0.005 ms |

Medians are separate and not additive; elapsed spans include scheduling.
Across both traced race runs, 23 eight-row seals were built synchronously,
zero were adopted, and their whole-seal medians were 34.74 and 34.72 ms.
The existing preparer adopted 39 images of width two or four. It reads at
most four successor rows and starts before current reclaim; raising that
limit alone cannot prepare eight successors when the current eight still
occupy all append slots. The close span includes more than checkpointing;
the pinned LibraVDB engine flushes buffered entries and may checkpoint
dirty state on close, but this run did not time those internals separately.

Both targeted Go suites (ordinary and race), the inherited crash and parity
guards, exact acknowledgment replay, audit completion and image caps passed.
The race exit-to-first-fresh-ACK range was 119.8--124.8 ms across these arms;
the results establish neither restart non-inferiority nor probe equivalence.

**Decision: no baseline change.** Next measure the pinned engine's close
subphases in the isolated image path. Compare any faster private-image
finalization against the standard close/reopen with the same recovered
records and fingerprints, independent reopen before publication, and process
cuts around commit. Do not skip durable work or move replay onto startup
without measuring it. Prepared-image experiments must account for when the
eight source rows can actually coexist with outstanding work.
