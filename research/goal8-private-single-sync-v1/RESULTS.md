# Goal 8: Private single-sync shortens close but does not restore Capture

In the staged restart with 40 Capture/s, 100 Recall/s and background
audits, all four ordinary arms met both serving deadlines. None of them
needed an eight-row seal during serving, so they are a negative control
for accidental activation, not evidence of an ordinary-build speedup.
The race-instrumented arms all passed the first-wave gate.

| Resumed race arm | Eight-row closes | Close median | Timely Capture / 160 | Late ACK | Busy | Recall p99 | Audit age p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 9 | 7.87 ms | 117 | 34 | 9 | 37.24 ms | 35.91 ms |
| Candidate 1 | 12 | 2.83 ms | 130 | 26 | 4 | 33.81 ms | 41.04 ms |
| Candidate 2 | 12 | 3.95 ms | 134 | 22 | 4 | 34.23 ms | 38.52 ms |
| Control 2 | 9 | 7.84 ms | 138 | 19 | 3 | 36.01 ms | 38.08 ms |

All 24 candidate eight-row images were independently reopened, verified
and committed. None used the private path in a control arm. Close median
was roughly halved, but candidate Capture counts fell between the two
controls. All 400 resumed Recalls were exact and timely in each arm.
Acknowledged-only Capture p99 was 181--194 ms in candidates versus
191--195 ms in controls; refused offers remain in the deadline denominator.
Audit age covers completed jobs across both waves, not rejected demand.
Every accepted audit completed; the candidate did not improve p95 age.
Race exit-to-first-fresh-ACK was 116.7--117.3 ms in candidates versus
110.3--115.8 ms in controls. No startup optimization was enabled; these
few observations do not establish restart non-inferiority.

Both builds passed eight process-death cuts each, including before and
after final sync and across manifest publication. On either side of
the sync, before publication, the append rows remained authoritative
and the unreferenced image was quarantined. Cuts during and after commit
preserved the existing all-or-nothing behavior. The injected barrier
error left all eight source rows in append and replayed all eight
receipts. This injected an error at the final-sync boundary; it was not
an OS-generated I/O error or a power-loss simulation. Both targeted
suites passed without race reports, and the parity, image limits, exact
receipt replay, and audit-completion checks held.

**Decision: retain the close improvement as feedstock; do not promote.**
The two write-and-sync stages can be consolidated for this prototype's
unpublished image without sacrificing the tested process-death behavior,
but the isolated saving did not close the serving gap. A future candidate
must measure improvements in the full slot-release cycle, not only close
time, and preserve original-row authority, independent reopen and restart
performance. Production adoption also needs storage/directory durability
validation under a real or faithful simulated power-loss model.
