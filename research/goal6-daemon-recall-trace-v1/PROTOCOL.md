# Configured Recall trace and eligible background cadence

Use the same no-backup daemon fixture, Unix socket, hash embeddings,
historical packets, 24-second mixed arrival schedule, 40 Capture/s,
100 Recall/s, 12 historical reads/s, and fixed rotations as the
configured service replay. The no-backup arm already missed
deadlines. Compare the four combinations of Recall trace off/on
and worker cadence 30,000/50 ms, repeated with reverse arm order.
Both run IDs retain the same mixed workload. Do not change ranking,
durability, snapshot checks, backup policy or defaults.

The client records dispatch time, time through the Unix-socket
round trip, and first response byte. The daemon records HTTP
decode, service and response encoding during traced requests.
Service accounting partitions search, candidate/model work, rank
and deltas, durable receipt persistence and pack/enqueue.
Record the existing receipt spans for writer-fence and journal
lock waits plus SQLite commit, including sync time as a nested
subset of commit. Report unassigned elapsed time explicitly.
Keep sampled foreground percentiles and deadline denominators
unchanged; use the 5% p99 trace perturbation screen separately
within cadence and repeat. A span does not establish causality.

Record worker ticks, ticks skipped because Recall was active,
dispatch/completion ages, queued and dropped nominations, and
stale/failed/completed outcomes. The 50 ms diagnostic cadence is
chosen to provide multiple eligible ticks, not proposed as a
production default. In each fast-cadence arm, after timed work,
allow a separate 7-second idle drain, issue one known stable
historical Recall, and sample again 500 ms later. Do not count
the idle result as a completion under sustained workload. Reap
and restart the fixture and retain acknowledged Capture replay,
late-read exclusion, and durable journal checks. Run with no
network provider or production configuration.
