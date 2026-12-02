# Goal 8: Rank-before-hydration reduces live Recall and Capture pressure

Both arms kept live-eight placement, verified cutoff pruning, and the
same full-backlog startup. All ordinary arms met both deadlines in
both waves and each retained all 264 rows. Ordinary live Recall p99
ranged from 15.4--19.2 ms with late hydration versus 17.2--19.9 ms
with eager hydration.

| Race arm | Live Recall p99 | Historical Recall p99 | Timely Recall / 400 | Timely Capture / 160 | Eventual ACK / 160 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 59.0 ms | 26.2 ms | 400 | 109 | 141 |
| Late 1 | 36.6 ms | 22.5 ms | 400 | 130 | 157 |
| Late 2 | 37.5 ms | 21.0 ms | 400 | 129 | 157 |
| Control 2 | 58.7 ms | 23.7 ms | 400 | 115 | 142 |

The two resumed race live cohorts ranked 17,730 and 17,712 verified
immutable hits before decoding 4,707 and 4,679 winners. About 73%
of those ranked hits did not undergo EventFramed payload decode.
Native search still returned metadata; this was not an ID-only
native index API. Neither scoped nor full eager fallback fired in
the serving arms. Median live search-decode span was 7.1--7.3 ms
versus 25.8 ms in controls; elapsed spans can include descheduling.

Race exit-to-first fresh ACK was 113.9--117.3 ms versus
118.6--121.7 ms; ordinary ranges overlapped. No restart penalty
was observed in these race arms, but two runs per arm do not
establish non-inferiority. Race first-wave serving all passed.
Both candidates still missed the resumed Capture gate, with
27 and 28 late ACKs and three busy responses each.

The deterministic guard matched ordered results and raw scores
at cutoff equality, on ties, through local expansion and
replacement. Missing evidence and incomplete coverage fell back
to eager search. All accepted audits completed, every ACK retired
and replayed exactly, and the image limits held. Both Go suites
and the inherited process-death guards passed; no race reports.
The deterministic parity guard does not equate live packets from
independently timed runs.

**Decision: retain as feedstock, no baseline change.** The scoped
Recall and Capture improvements repeat with the same pruning
policy. Retest per-offer Capture admission and publication phases
with this faster Recall candidate: the earlier proportions of
capacity waits and pre-commit deadline misses need not apply to
the remaining misses.
