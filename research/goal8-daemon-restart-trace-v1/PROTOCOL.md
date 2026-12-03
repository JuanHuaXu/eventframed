# Full daemon restart through a fresh durable Capture

Keep the coherent graph pair, ordinary journal admission, grouped
Capture, eight-slot worker, local hash embedding, and Unix socket.
Compare two durable cuts: light with nine events and one historical
journal, and loaded with the same seed plus the 24-second 40
Capture/s, 100 Recall/s, 12 historical read/s and 40-rotation
schedule. Before killing the first process both cuts acknowledge
one more distinct Capture. No backups, no new fields in the
runtime contract, and no external services.

In each cut compare startup markers off/on, in fresh roots, with
reverse order in the second repetition. Measurements start in the
parent after the killed process is reaped and end when it receives
the first new Capture acknowledgement from the replacement
daemon. Record parent launch-return and readiness separately.
After the timed interval, replay the 960 scheduled Captures in
each loaded cut as exact duplicates. Verify the historical
Recall cutoff and offline journal count in both cuts. The seed
and marker Captures are not part of the duplicate-replay count.
A light cut is not an empty fresh database, nor is a process-cold
restart a reboot or cold host cache.

In traced arms use a separate child's monotonic timeline for
process entry, native corpus open, generation reopen and binding
checks, rank SQLite open, service construction, graph-view prime,
listener, and the first Capture from handler entry through durable
service return. Batch the marks into one diagnostic line before
the first Capture response. Do not subtract unrelated process
clocks. Child durations can be compared as contained subintervals
of the parent elapsed clock, not as absolute timestamps. Ready
polling and the response are kept in the parent deadline.

Use the absolute 100 ms reap-to-fresh-Capture deadline for both
cuts. For each matched trace/control pair report whether the
extra instrumentation increases this latency by more than 5%;
do not use traced timings as proof of a release speedup. Keep
all arms, including misses. These small same-host repetitions
are phase diagnostics, not a statistical claim about production
or host power loss. No initialization may be deferred past
readiness as part of this measurement.
