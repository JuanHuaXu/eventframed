# Durable booking under paced, bursty and overloaded arrivals

Replay 96 distinct valid offers into a bounded FIFO (16 waiting
slots, one durable writer) on three fixed schedules. Paced is
one every 750 us; burst is eight every 1 ms; pressure is one
every 40 us. The same WAL/FULL transaction and exact generation
check are used in all arms. Measure singleton commits, groups
up to eight from already queued offers, and groups up to eight
with a maximum 250 us nominal collection wait. The timer is
not a real-time guarantee; measure the actual elapsed wait.
No accepted booking is dropped or acknowledged before commit.

Counterbalance order across four independently recreated
fixtures per arrival shape. Count all offers, refusals,
durable success, group shape, and latency from intended offer,
queue admission and group opening. A 2 ms diagnostic deadline
counts refused offers as misses. Verify exact booked count
after reopen. Run race process cuts separately. This is local
booking service evidence, not Capture/Recall coexistence,
real verifier completion or production readiness.
