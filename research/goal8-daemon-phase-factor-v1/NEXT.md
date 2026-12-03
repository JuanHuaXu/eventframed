# Turn workload attribution into a serving test

Keep all four clock combinations in the test suite. A better
arrival clock is not deployable server behavior. To test a
server-side change, preserve the synchronized adversarial
offers and measure from their original deadlines.

In a separate attribution run, capture the writer ownership
windows for grouped Capture, rotation, and journal publication
on the daemon's monotonic clock. For each historical offer,
record whether event search and receipt admission overlap an
active writer, the wait for that writer, and the extra wait
after it releases. Bound trace storage and compare trace-on
versus trace-off on both workload families. This distinguishes
one long write from consecutive writers or reader convoying.

If consecutive writes dominate, trial a bounded chance for
already-waiting readers between committed Capture groups.
Do not interrupt a durable transaction or allow indefinite
reader priority. Preserve exact version validation and receipt
durability, charge waiting back to the original offers, and
check that Capture throughput, full restart and audit coverage
do not regress. A shortfall from within one atomic writer needs
a different intervention; do not claim that fair queuing
shortens an indivisible commit.
