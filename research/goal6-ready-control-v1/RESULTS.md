# Source readiness helps, but the first ready batch still misses

Each row covers four waves: 384 audit offers (48 heads), 160 Capture
offers, and 400 Recall offers. Audit deadlines were 20 ms and foreground
deadlines 100 ms, measured from original offer. Refusals and expiries
stay in the denominator.

| Build and source timing | Timely audits | Eventually applied | Timely Capture | Timely Recall |
| --- | ---: | ---: | ---: | ---: |
| Ordinary, all ready | 352 | 384 | 160 | 400 |
| Ordinary, shifted heads | 88 | 378 | 160 | 400 |
| Race, all ready | 0 | 366 | 10 | 1 |
| Race, shifted heads | 0 | 349 | 12 | 0 |

No wave met the full gate. All four ordinary all-ready waves reached
88/96. In each, all eight missed audits were from the first batch.
First batch completion took 21.390-26.593 ms. The recorded application
callback took 14.692-16.940 ms, versus booking 1.757-2.920 ms and
offer-to-dispatch 0.173-0.753 ms. The callback includes preparation and
the durable write, so these timings do not separate a cold application
path from contention with the first foreground offers.

Under race instrumentation even the all-ready arm expired 18 heads
before processing. There were no source waits in that arm; ready bytes
alone do not protect a head against the lease ending before dispatch.
The shifted race arm refused one eight-offer batch. Race timings are
stress evidence, not release timings.

Replay accounting, authenticated wake, and disposition controls passed
in both builds. No code or baseline promotion. Test a first-batch phase
split next: service preparation, writer wait, transaction hold, and
completion seal. Vary the relative foreground/audit start phase before
considering a warm-up. If testing explicit warm-up, include its cost
in restart-to-first-acknowledgment; do not simply omit the first batch.

Run `bash run.sh FRESH_OUTPUT_DIR` in the research checkout, then
`node score.mjs FRESH_OUTPUT_DIR`. The scorer also reads archived gzip
logs. Source schedules and all data are synthetic; no production use.
