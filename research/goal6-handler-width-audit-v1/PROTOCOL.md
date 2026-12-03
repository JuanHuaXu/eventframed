# Foreground worker width with historical audits held fixed

Compare four, eight, and twelve Recall workers on the pinned
in-process EventFramed Capture and Recall handlers. Keep the
one Capture worker, queue capacities, 40 Capture/s, 100 Recall/s,
and 12 historical audits/s identical. Every arm uses the same
ready-only retention policy and clustered audit offers. Test
two new data seeds under steady and clustered foreground
arrivals; counterbalance arm order. Race-test the clustered
subset. No external socket, production workspace, or provider.

Carry a bounded request trace through the genuine foreground
handler to the local native store. Distinguish dispatcher/worker
queue delay, handler execution, Capture writer and event lock
wait, Recall journal stripe wait, shared writer read-lock wait,
and native journal insert. An insert span includes lower-layer
service and waiting; it is not automatically disk synchronization.
Do not add marginal quantiles or attribute an entire tail delta
to overlapping intervals. Traces are on in all timed arms;
there is no observer-neutrality claim.

All offered requests count, including refusals and errors.
Preserve the 100 ms foreground and 20 ms audit deadlines, exact
offer-time committed audit scopes, and cutoff correctness.
After each wave, reopen the database and verify every acknowledged
Capture and Recall journal by identity, tenant, session, and
cutoff as applicable. A successful HTTP response without a
durable eligible witness is a test failure.

For a serving candidate require no misses plus Capture p99
within 5% of four workers in every ordinary block, with
strictly lower clustered Recall p99 in both seeds. Race results
stress correctness and separate backlog from lock acquisition;
they are not estimates of release-build latency.
