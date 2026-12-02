# Goal 8: One durable lane handoff preserves receipts, not yet restart time

The prototype used the pinned EventFramed Store and an actual SQLite
WAL manifest. A full lane stayed readable while a checked transaction
made a precreated successor the only writable lane. New writes retained
the same intent, native-write and receipt protocol. No recopy or
retirement was needed to accept the ninth row, and there was still a
hard bound of 16 rows and two lane generations (not a file-byte
bound).

| Build / configuration | Timely of 11 new offers per run | Ninth total ACK | Exact lookup p95 | Clean reopen after load |
| --- | ---: | ---: | ---: | ---: |
| Ordinary / single eight | 1 | Refused | 1.06--2.45 ms | 7.00--7.86 ms |
| Ordinary / single sixteen | 9 | 9.94--10.71 ms | 9.29--13.39 ms | 7.00--7.89 ms |
| Ordinary / two eight | 9 | 10.14--11.20 ms | 6.21--9.66 ms | 11.27--13.18 ms |
| Race / single eight | 1 | Refused | 3.95--4.38 ms | 15.12--16.33 ms |
| Race / single sixteen | 9 | 10.43--12.52 ms | 9.68--14.26 ms | 14.38--15.70 ms |
| Race / two eight | 9 | 9.87--11.72 ms | 8.22--12.58 ms | 19.64--21.67 ms |

The two-lane design accepted eight more offers than single-eight before
refusing at capacity, but so did single-sixteen. There is no demonstrated
acceptance advantage over equal capacity in this fixture. Both two-lane
reopen ranges were above their equal-capacity controls. Reopen includes
checking the full bounded frontier, not a running daemon's exit-to-first-ACK
interval. The ranges are two observed blocks per build, not intervals.
Lookups are exact ID retrievals, including seven deliberate future-cutoff
misses per block, not the full Recall endpoint.

All six SIGKILL cuts passed in each build. Before the flip commits,
recovery sees lane zero active; afterward it sees lane one active.
The ninth receipt is absent through the intent-only cut, and replays
exactly after the native write or receipt cut. Every acknowledged row
kept its payload, vector and original global revision; a changed retry
was refused. The independent unexplained-row guard failed closed
without promoting an otherwise valid pending receipt. Both targeted
Go suites passed with no race report. Post-kill reopen was 8.24--10.04
ms ordinary and 15.49--17.98 ms under race instrumentation for these
partially filled roots. These tests do not simulate power loss.

**Decision: retain recovery evidence, no baseline change.** A one-way
handoff alone is finite headroom, not a sustainable rescue. The next
qualification must retire or adopt the frozen generation, bound and
recycle at least one successor without changing old receipts, and show
which reads pin each generation. Then compare multiple handoffs under
the full 40 Capture/s and 100 Recall/s workload with audits, including
equal total capacity and matched exit-to-first-ACK controls. Tighten
reopen before promotion; do not infer restart parity or durable
directory persistence from this prototype.
