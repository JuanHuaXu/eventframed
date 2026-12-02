# Goal 8: Verified cutoff pruning reduces historical Recall work

Both arms used the same live-eight placement policy and startup path.
The candidate only skipped immutable Flat images whose verified
availability minimum was strictly after the query cutoff. Both
ordinary candidates skipped 5,108--5,110 image searches across their
300 resumed historical Recalls each; neither skipped an image for
the live cutoff in this replay.

| Race arm | Historical Recall p99 | Live Recall p99 | All Recall p99 | Timely Recall / 400 | Timely Capture / 160 | Eventual Capture ACK / 160 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 81.2 ms | 93.7 ms | 89.8 ms | 399 | 105 | 129 |
| Prune 1 | 24.9 ms | 59.6 ms | 58.3 ms | 400 | 117 | 146 |
| Prune 2 | 22.0 ms | 62.2 ms | 57.6 ms | 400 | 121 | 145 |
| Control 2 | 71.9 ms | 84.2 ms | 80.8 ms | 400 | 92 | 121 |

The race candidates skipped 5,087 and 5,053 image searches across
their 300 historical offers each, and zero in the live cohort.
Historical frozen-search median fell from 30.6--33.9 ms to
2.4--2.5 ms; native decode median fell from 30.0--33.5 ms to
3.2--3.3 ms. Live Recall also improved in these two samples, but
no image was skipped on its own requests; shared work or variation
can explain that difference. Neither candidate met 160/160 Capture.

All ordinary arms met both gates and resumed Recall p99 was
14.4--15.0 ms versus 16.9--18.7 ms in controls. Race first-wave
Captures all met the deadline. Race exit-to-first-fresh-ACK was
118.8--121.7 ms against 116.8--118.1 ms. Ordinary ranges overlapped.
This does not establish restart non-inferiority; the proof build
is part of the measured candidate.

The focused parity guard passed in ordinary and race builds:
identical ordered IDs, payloads, distances and ties at tested
cutoffs, including equality and one nanosecond before it; no
stale bound on a replacement image; full search when native
count exceeded manifest membership. End-to-end cutoff, retirement,
exact receipt replay, capacity and crash guards passed. Every
accepted audit completed; no race report. The ranking parity
claim is for the deterministic guard, not an assertion that two
independently timed live packets are byte-identical.

**Decision: retain as feedstock, no baseline change.** The pruning
component helped the named historical and mixed fixture. The
production and strict Capture gates remain open. Next, avoid
decoding rows before they can affect global ranking on live
queries. That needs a separate exact eligibility and tie-order
witness and must not weaken the handling of unknown metadata.
