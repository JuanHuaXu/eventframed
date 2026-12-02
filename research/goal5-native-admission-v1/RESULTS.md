# Bounded audit admission preserves timely counts but misses race deadlines

Control and treatments used the same 12 ms pacing, 25 ms expiry,
exact Recall shortcuts, and synthetic request schedules. All 18
ordinary/race waves met 160/160 Capture deadlines; recovered receipts,
packet journals, cutoffs, and audit/permit accounting passed.
The control permit limit never refused a nomination.

| Build | Schedule | Timely Recall (of 800), control / 1 / 2 | Timely audits, control / 1 / 2 | Permit refusals, 1 / 2 | Joint pass |
| --- | ---: | --- | --- | --- | --- |
| Ordinary | 2521 | 800 / 800 / 800 | 307 / 305 / 305 | 46 / 0 | Both |
| Ordinary | 2543 | 800 / 800 / 800 | 305 / 293 / 303 | 51 / 2 | 2 only |
| Ordinary | 2579 | 800 / 800 / 800 | 303 / 297 / 310 | 53 / 2 | 2 only |
| Race | 2521 | 571 / 637 / 605 | 161 / 176 / 165 | 137 / 42 | Neither |
| Race | 2543 | 629 / 647 / 628 | 173 / 179 / 170 | 151 / 27 | Neither |
| Race | 2579 | 639 / 593 / 569 | 165 / 172 / 162 | 139 / 22 | Neither |

Both limits met the 95% timely-audit count guard in all six
comparisons. In the race build, one slot refused 137-151 offers
but expired none, versus 7-13 expirations in the control. Two
slots refused 22-42 and expired 0-4. This shows that admission
can discard more nominations without reducing timely completions
below the guard; it does not establish that the omitted jobs had
no useful information. Enqueue calls were measured separately
from identical HTTP offer counts, and complete disposition counts
are in the machine-readable summary.

One slot missed the ordinary returned-packet p99 guard in two
comparisons. Neither candidate met the absolute race Recall gate.
At schedule 2579 both Recall classes regressed, despite lower
returned-packet p99, and one-slot first ACK reached 134.049 ms.
The two-slot candidate lost timely live Recall at schedule 2543,
so it met the full relative race gate in only one comparison.

**Decision:** retain the two-slot ordinary result and the race
audit-count result as components, not a baseline move. Stop
tuning slot counts alone. Separate nomination cost and execution
cost with an instrumented, no-execution diagnostic under the same
exact foreground workload, without treating disabled audits as
a candidate policy. There is no agent-utility or deployment result.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` from this directory.
The ordinary and race runner uses and removes its own Go cache.
Rescore the archived logs with `node score.mjs .`.
