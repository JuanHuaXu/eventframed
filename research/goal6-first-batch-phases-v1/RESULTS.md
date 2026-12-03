# Writer contention moves the late batch

Each arm offered 384 all-ready audits, 160 Captures and 400 Recalls
over four ordinary waves. All foreground requests met 100 ms and all
audits eventually applied without refusal or expiry.

| First audit relative to foreground | Audits by 20 ms | First batch by 20 ms | Whole waves passing |
| --- | ---: | ---: | ---: |
| -35 ms | 352/384 | 4/4 | 0/4 |
| 0 ms | 352/384 | 0/4 | 0/4 |
| +13 ms | 376/384 | 3/4 | 3/4 |

The early first batches all completed before foreground offers, in
12.280-15.842 ms. Each early wave instead missed its second batch,
which took 21.061-32.464 ms and spent 8.404-13.837 ms waiting for
the writer lock. At zero offset, only the first batches missed:
22.029-24.273 ms including 4.141-6.633 ms of writer wait, compared
with less than 0.001 ms writer wait for early first batches. The
one late +13 ms first batch spent 5.388 ms in writer wait.

Under race instrumentation, no audit met 20 ms. Eventual audit totals
were 374, 377 and 369 of 384 for -35, 0 and +13 ms respectively; the
rest expired and none were refused. The race build did not meet
foreground targets. Exact replay and the carried recovery, trust, and
disposition tests passed in both builds.

Preparation and transaction hold still consume deadline budget.
Subtracting a measured wait does not predict the counterfactual:
changing admission may also change preparation, lock order and
foreground wait. This test measures lock wait, not which owner held
it. The +13 ms condition was an imposed workload phase, not an online
scheduling policy or a generalizable improvement. Neither an early
first audit nor a fixed offset merits promotion.

Keep the negative result and phase instrumentation. Next test should
identify the blocking writer, then evaluate reducing its hold or a
bounded handoff policy against fresh workload phases. Charge any added
foreground latency, preserve FIFO and restart behavior, and retain
original deadlines. No production or provider use.

Run `bash run.sh FRESH_OUTPUT_DIR` in the research checkout and
`node score.mjs FRESH_OUTPUT_DIR`; the scorer also reads gzip archives.
